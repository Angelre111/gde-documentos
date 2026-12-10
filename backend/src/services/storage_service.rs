use crate::config::Config;
use crate::error::AppError;

pub struct StorageService;

fn object_url(cfg: &Config, path: &str) -> String {
    format!(
        "{}/storage/v1/object/{}/{}",
        cfg.supabase_url.trim_end_matches('/'),
        cfg.attachments_bucket,
        path
    )
}

impl StorageService {
    pub async fn upload(cfg: &Config, path: &str, bytes: Vec<u8>, mime: &str) -> Result<(), AppError> {
        let resp = reqwest::Client::new()
            .post(object_url(cfg, path))
            .bearer_auth(&cfg.supabase_secret_key)
            .header("Content-Type", mime)
            .header("x-upsert", "false")
            .body(bytes)
            .send()
            .await
            .map_err(|e| AppError::Internal(anyhow::anyhow!("storage upload request: {e}")))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(AppError::Internal(anyhow::anyhow!(
                "storage upload failed ({status}): {body}"
            )));
        }
        Ok(())
    }

    pub async fn download(cfg: &Config, path: &str) -> Result<Vec<u8>, AppError> {
        let resp = reqwest::Client::new()
            .get(object_url(cfg, path))
            .bearer_auth(&cfg.supabase_secret_key)
            .send()
            .await
            .map_err(|e| AppError::Internal(anyhow::anyhow!("storage download request: {e}")))?;

        if !resp.status().is_success() {
            let status = resp.status();
            return Err(AppError::Internal(anyhow::anyhow!(
                "storage download failed ({status})"
            )));
        }
        let bytes = resp
            .bytes()
            .await
            .map_err(|e| AppError::Internal(anyhow::anyhow!("storage download body: {e}")))?;
        Ok(bytes.to_vec())
    }

    pub async fn delete(cfg: &Config, path: &str) -> Result<(), AppError> {
        let resp = reqwest::Client::new()
            .delete(object_url(cfg, path))
            .bearer_auth(&cfg.supabase_secret_key)
            .send()
            .await
            .map_err(|e| AppError::Internal(anyhow::anyhow!("storage delete request: {e}")))?;

        // 404 = ya no existe → OK (idempotente)
        if resp.status().is_success() || resp.status().as_u16() == 404 {
            return Ok(());
        }
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        Err(AppError::Internal(anyhow::anyhow!(
            "storage delete failed ({status}): {body}"
        )))
    }
}