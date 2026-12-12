from datetime import datetime, timedelta

from airflow import DAG
from airflow.operators.python import PythonOperator

default_args = {
    "owner": "rational-returns",
    "depends_on_past": False,
    "email_on_failure": False,
    "retries": 2,
    "retry_delay": timedelta(minutes=5),
}


def scrape_market():
    from app.pipelines.tasks import task_scrape_market
    return task_scrape_market()


def etl_market():
    from app.pipelines.tasks import task_etl_market
    return task_etl_market()


with DAG(
    dag_id="market_data_daily",
    default_args=default_args,
    description="yfinance scraper → Parquet → DuckDB ETL → TimescaleDB",
    schedule="0 6 * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    tags=["market", "etl"],
) as dag:
    scrape = PythonOperator(
        task_id="scrape_yfinance",
        python_callable=scrape_market,
    )
    etl = PythonOperator(
        task_id="etl_to_timescale",
        python_callable=etl_market,
    )
    scrape >> etl
