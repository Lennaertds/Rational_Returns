from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    environment: str = "development"
    cors_origins: str = "http://localhost:3001"

    database_url: str = "postgresql://postgres:postgres@postgres:5432/rational_returns"
    timescale_url: str = "postgresql://tsdb:tsdb_password@timescaledb:5432/market_data"
    elasticsearch_url: str = "http://elasticsearch:9200"
    ollama_url: str = "http://ollama:11434"
    nest_api_url: str = "http://nest-api:3000"
    internal_api_key: str = "dev-internal-api-key"

    data_dir: str = "/app/data"
    scraper_tickers: str = "AAPL,MSFT,GOOGL,AMZN,TSLA,NVDA,META,JPM,V,DIS"

    reddit_client_id: str = ""
    reddit_client_secret: str = ""
    reddit_user_agent: str = "RationalReturns/1.0"
    reddit_subreddits: str = "investing,stocks,wallstreetbets"

    news_api_key: str = ""
    news_rss_feeds: str = (
        "https://feeds.finance.yahoo.com/rss/2.0/headline?s=AAPL&region=US&lang=en-US,"
        "https://www.investing.com/rss/news_25.rss"
    )

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def ticker_list(self) -> list[str]:
        return [t.strip().upper() for t in self.scraper_tickers.split(",") if t.strip()]

    @property
    def subreddit_list(self) -> list[str]:
        return [s.strip() for s in self.reddit_subreddits.split(",") if s.strip()]

    @property
    def rss_feed_list(self) -> list[str]:
        return [u.strip() for u in self.news_rss_feeds.split(",") if u.strip()]

    @property
    def raw_data_dir(self) -> str:
        return f"{self.data_dir}/raw"

    @property
    def market_parquet_dir(self) -> str:
        return f"{self.raw_data_dir}/market"

    @property
    def reddit_parquet_dir(self) -> str:
        return f"{self.raw_data_dir}/reddit"

    @property
    def news_parquet_dir(self) -> str:
        return f"{self.raw_data_dir}/news"


settings = Settings()
