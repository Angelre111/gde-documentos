use serde::Serialize;

pub use crate::models::dashboard::DashboardSummary;

#[derive(Debug, Serialize)]
pub struct DashboardSummaryResponse {
    pub data: DashboardSummary,
}