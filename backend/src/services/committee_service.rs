use chrono::NaiveDate;
use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppError;
use crate::models::committee::CommitteeStatus;
use crate::repositories::committee_repo::{
    CommitteeKindRepository, CommitteeMemberWithPerson, CommitteeRepository, CommitteeWithRelations,
};
use crate::schemas::committee::{
    AddMemberRequest, CommitteeKindListQuery, CreateCommitteeKindRequest, CreateCommitteeRequest,
    UpdateCommitteeKindRequest, UpdateCommitteeRequest,
};

pub struct CommitteeService;

impl CommitteeService {
    pub async fn create(
        db: &PgPool,
        req: CreateCommitteeRequest,
    ) -> Result<CommitteeWithRelations, AppError> {
        validate_committee_core(&req.name, &req.period, req.start_date, req.end_date)?;

        if !CommitteeRepository::kind_exists(db, req.kind_id).await? {
            return Err(AppError::unprocessable(
                "KIND_NOT_FOUND",
                "kind_id no existe o está eliminado",
            ));
        }

        if let Some(coord) = req.coordinator_id {
            if !CommitteeRepository::person_exists(db, coord).await? {
                return Err(AppError::unprocessable(
                    "COORDINATOR_NOT_FOUND",
                    "coordinator_id no existe o está eliminado",
                ));
            }
        }

        CommitteeRepository::create(
            db,
            req.kind_id,
            req.name.trim().to_owned(),
            req.period.trim().to_owned(),
            req.coordinator_id,
            req.start_date,
            req.end_date,
            req.notes,
        )
        .await
        .map_err(map_unique_committee)
    }

    pub async fn update(
        db: &PgPool,
        id: Uuid,
        req: UpdateCommitteeRequest,
    ) -> Result<CommitteeWithRelations, AppError> {
        let current = CommitteeRepository::find_by_id(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))?;

        if current.deleted_at.is_some() {
            return Err(AppError::not_found(
                "COMMITTEE_NOT_FOUND",
                "Comité eliminado",
            ));
        }

        // Validaciones sobre valores efectivos (los nuevos si vienen, si no los actuales)
        let effective_name = req.name.as_deref().unwrap_or(&current.name);
        let effective_period = req.period.as_deref().unwrap_or(&current.period);
        let effective_start = req.start_date.or(current.start_date);
        let effective_end = req.end_date.or(current.end_date);
        validate_committee_core(effective_name, effective_period, effective_start, effective_end)?;

        if let Some(kind_id) = req.kind_id {
            if !CommitteeRepository::kind_exists(db, kind_id).await? {
                return Err(AppError::unprocessable(
                    "KIND_NOT_FOUND",
                    "kind_id no existe o está eliminado",
                ));
            }
        }
        if let Some(coord) = req.coordinator_id {
            if !CommitteeRepository::person_exists(db, coord).await? {
                return Err(AppError::unprocessable(
                    "COORDINATOR_NOT_FOUND",
                    "coordinator_id no existe o está eliminado",
                ));
            }
        }

        let replace_coordinator = req.coordinator_id.is_some();
        let replace_dates = req.start_date.is_some() || req.end_date.is_some();
        let replace_notes = req.notes.is_some();

        CommitteeRepository::update(
            db,
            id,
            req.kind_id,
            req.name.map(|s| s.trim().to_owned()),
            req.period.map(|s| s.trim().to_owned()),
            req.coordinator_id,
            req.start_date,
            req.end_date,
            req.notes,
            replace_coordinator,
            replace_dates,
            replace_notes,
        )
        .await
        .map_err(map_unique_committee)?
        .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))
    }

    pub async fn soft_delete(db: &PgPool, id: Uuid) -> Result<(), AppError> {
        let current = CommitteeRepository::find_by_id(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))?;
        if current.deleted_at.is_some() {
            return Err(AppError::not_found(
                "COMMITTEE_NOT_FOUND",
                "Comité ya eliminado",
            ));
        }

        let active_docs = CommitteeRepository::active_documents_for_committee(db, id).await?;
        if active_docs > 0 {
            return Err(AppError::conflict(
                "COMMITTEE_IN_USE",
                format!("El comité tiene {} documento(s) asociado(s)", active_docs),
            ));
        }

        CommitteeRepository::soft_delete(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))?;
        Ok(())
    }

    pub async fn set_status(
        db: &PgPool,
        id: Uuid,
        target: CommitteeStatus,
    ) -> Result<CommitteeWithRelations, AppError> {
        let current = CommitteeRepository::find_by_id(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))?;
        if current.deleted_at.is_some() {
            return Err(AppError::not_found(
                "COMMITTEE_NOT_FOUND",
                "Comité eliminado",
            ));
        }
        if current.status == target {
            return Err(AppError::conflict(
                "NO_OP",
                format!("El comité ya está '{}'", target.as_str()),
            ));
        }
        CommitteeRepository::update_status(db, id, target)
            .await?
            .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))
    }

    // ---------- members ----------

    pub async fn list_members(
        db: &PgPool,
        committee_id: Uuid,
    ) -> Result<Vec<CommitteeMemberWithPerson>, AppError> {
        ensure_committee_alive(db, committee_id).await?;
        Ok(CommitteeRepository::list_members(db, committee_id).await?)
    }

    pub async fn add_member(
        db: &PgPool,
        committee_id: Uuid,
        req: AddMemberRequest,
    ) -> Result<Vec<CommitteeMemberWithPerson>, AppError> {
        ensure_committee_alive(db, committee_id).await?;

        if !CommitteeRepository::person_exists(db, req.person_id).await? {
            return Err(AppError::unprocessable(
                "PERSON_NOT_FOUND",
                "person_id no existe o está eliminado",
            ));
        }

        let role = req.role.map(|s| s.trim().to_owned()).filter(|s| !s.is_empty());

        match CommitteeRepository::add_member(db, committee_id, req.person_id, role, req.joined_at)
            .await
        {
            Ok(_) => Ok(CommitteeRepository::list_members(db, committee_id).await?),
            Err(sqlx::Error::Database(db_err)) if db_err.code().as_deref() == Some("23505") => {
                Err(AppError::conflict(
                    "MEMBER_DUPLICATE",
                    "La persona ya es miembro de este comité",
                ))
            }
            Err(e) => Err(e.into()),
        }
    }

    pub async fn remove_member(
        db: &PgPool,
        committee_id: Uuid,
        person_id: Uuid,
    ) -> Result<(), AppError> {
        ensure_committee_alive(db, committee_id).await?;
        let affected = CommitteeRepository::remove_member(db, committee_id, person_id).await?;
        if affected == 0 {
            return Err(AppError::not_found(
                "MEMBER_NOT_FOUND",
                "La persona no es miembro de este comité",
            ));
        }
        Ok(())
    }

    // ---------- kinds ----------

    pub async fn list_kinds(
        db: &PgPool,
        q: &CommitteeKindListQuery,
    ) -> Result<Vec<crate::models::committee::CommitteeKind>, AppError> {
        Ok(CommitteeKindRepository::list(db, q).await?)
    }

    pub async fn create_kind(
        db: &PgPool,
        req: CreateCommitteeKindRequest,
    ) -> Result<crate::models::committee::CommitteeKind, AppError> {
        let name = req.name.trim().to_owned();
        if name.is_empty() {
            return Err(AppError::unprocessable(
                "NAME_REQUIRED",
                "name no puede estar vacío",
            ));
        }
        CommitteeKindRepository::create(db, name)
            .await
            .map_err(map_unique_kind)
    }

    pub async fn update_kind(
        db: &PgPool,
        id: Uuid,
        req: UpdateCommitteeKindRequest,
    ) -> Result<crate::models::committee::CommitteeKind, AppError> {
        let name = req.name.map(|s| s.trim().to_owned());
        if let Some(n) = &name {
            if n.is_empty() {
                return Err(AppError::unprocessable(
                    "NAME_REQUIRED",
                    "name no puede estar vacío",
                ));
            }
        }
        CommitteeKindRepository::update(db, id, name, req.active)
            .await
            .map_err(map_unique_kind)?
            .ok_or_else(|| {
                AppError::not_found("KIND_NOT_FOUND", "Tipo de comité no encontrado")
            })
    }

    pub async fn delete_kind(db: &PgPool, id: Uuid) -> Result<(), AppError> {
        let n = CommitteeKindRepository::in_use(db, id).await?;
        if n > 0 {
            return Err(AppError::conflict(
                "KIND_IN_USE",
                format!("El tipo tiene {} comité(s) asociado(s)", n),
            ));
        }
        CommitteeKindRepository::soft_delete(db, id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("KIND_NOT_FOUND", "Tipo de comité no encontrado")
            })?;
        Ok(())
    }
}

// ---------- helpers ----------

fn validate_committee_core(
    name: &str,
    period: &str,
    start: Option<NaiveDate>,
    end: Option<NaiveDate>,
) -> Result<(), AppError> {
    if name.trim().is_empty() {
        return Err(AppError::unprocessable("NAME_REQUIRED", "name no puede estar vacío"));
    }
    if period.trim().is_empty() {
        return Err(AppError::unprocessable(
            "PERIOD_REQUIRED",
            "period no puede estar vacío",
        ));
    }
    if let (Some(s), Some(e)) = (start, end) {
        if e < s {
            return Err(AppError::unprocessable(
                "DATES_INVALID",
                "end_date debe ser >= start_date",
            ));
        }
    }
    Ok(())
}

async fn ensure_committee_alive(db: &PgPool, id: Uuid) -> Result<(), AppError> {
    let current = CommitteeRepository::find_by_id(db, id)
        .await?
        .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))?;
    if current.deleted_at.is_some() {
        return Err(AppError::not_found(
            "COMMITTEE_NOT_FOUND",
            "Comité eliminado",
        ));
    }
    Ok(())
}

fn map_unique_committee(err: sqlx::Error) -> AppError {
    if let sqlx::Error::Database(db_err) = &err {
        if db_err.code().as_deref() == Some("23505") {
            return AppError::conflict(
                "COMMITTEE_DUPLICATE",
                "Ya existe un comité con ese (kind, name, period)",
            );
        }
    }
    err.into()
}

fn map_unique_kind(err: sqlx::Error) -> AppError {
    if let sqlx::Error::Database(db_err) = &err {
        if db_err.code().as_deref() == Some("23505") {
            return AppError::conflict(
                "KIND_DUPLICATE",
                "Ya existe un tipo de comité con ese nombre",
            );
        }
    }
    err.into()
}