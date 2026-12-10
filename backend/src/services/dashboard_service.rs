use sqlx::PgPool;

use crate::error::AppError;
use crate::models::dashboard::DashboardSummary;
use crate::repositories::dashboard_repo::DashboardRepository;

pub struct DashboardService;

impl DashboardService {
    pub async fn summary(db: &PgPool) -> Result<DashboardSummary, AppError> {
        let (documents, loans, intake, committees) = tokio::join!(
            DashboardRepository::documents(db),
            DashboardRepository::loans(db),
            DashboardRepository::intake(db),
            DashboardRepository::committees(db),
        );

        Ok(DashboardSummary {
            documents: documents?,
            loans: loans?,
            intake: intake?,
            committees: committees?,
        })
    }
}