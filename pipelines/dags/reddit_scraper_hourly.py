from datetime import datetime, timedelta

from airflow import DAG
from airflow.operators.python import PythonOperator

default_args = {
    "owner": "rational-returns",
    "depends_on_past": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=3),
}


def scrape_reddit():
    from app.pipelines.tasks import task_scrape_reddit
    return task_scrape_reddit()


def load_reddit_es():
    from app.pipelines.tasks import task_load_reddit_es
    return task_load_reddit_es()


with DAG(
    dag_id="reddit_scraper_hourly",
    default_args=default_args,
    description="Reddit scraper → Parquet → Elasticsearch",
    schedule="0 * * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    tags=["reddit", "social"],
) as dag:
    scrape = PythonOperator(
        task_id="scrape_reddit",
        python_callable=scrape_reddit,
    )
    index = PythonOperator(
        task_id="index_elasticsearch",
        python_callable=load_reddit_es,
    )
    scrape >> index
