from datetime import datetime, timedelta

from airflow import DAG
from airflow.operators.python import PythonOperator

default_args = {
    "owner": "rational-returns",
    "depends_on_past": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=3),
}


def scrape_news():
    from app.pipelines.tasks import task_scrape_news
    return task_scrape_news()


def load_news_es():
    from app.pipelines.tasks import task_load_news_es
    return task_load_news_es()


with DAG(
    dag_id="news_scraper_hourly",
    default_args=default_args,
    description="Nieuws scraper (RSS + NewsAPI) → Parquet → Elasticsearch",
    schedule="30 * * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    tags=["news", "rss"],
) as dag:
    scrape = PythonOperator(
        task_id="scrape_news",
        python_callable=scrape_news,
    )
    index = PythonOperator(
        task_id="index_elasticsearch",
        python_callable=load_news_es,
    )
    scrape >> index
