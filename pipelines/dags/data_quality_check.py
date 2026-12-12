from datetime import datetime, timedelta

from airflow import DAG
from airflow.operators.python import PythonOperator

default_args = {
    "owner": "rational-returns",
    "depends_on_past": False,
    "retries": 0,
}


def run_quality_checks():
    from app.pipelines.tasks import task_validate_all
    return task_validate_all()


with DAG(
    dag_id="data_quality_check",
    default_args=default_args,
    description="Validatie van Parquet-data na ingestie (null-checks, prijsmarges, datums)",
    schedule="0 7 * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    tags=["quality", "validation"],
) as dag:
    PythonOperator(
        task_id="validate_all_sources",
        python_callable=run_quality_checks,
    )
