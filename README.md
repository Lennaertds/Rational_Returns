# Rational Returns 🧠💼

> **An AI-driven investment intelligence platform filtering market noise into rational insights for long-term UCITS ETF investors.**

*Note: This repository contains the architectural blueprint, documentation, and system design. The core engine and pipeline source code are kept private/closed-source.*

---

## 📌 Project Overview
Rational Returns is a production-grade data pipeline and reasoning AI engine designed to eliminate emotional bias (FOMO and panic) from the European ETF market. 

Instead of showing basic price charts, the platform ingests thousands of unstructured financial news sources, macro-economic reports, and premium API feeds 24/7. It processes this data through local LLMs to generate the **Rational Ratio**—a clean, data-driven market sentiment score.

---

## 🏗️ System Architecture & Data Lifecycle

The engine is built with an **asset-light, high-performance infrastructure** running locally on **Arch Linux (Hyprland WM)**, powered by a dedicated **Radeon RX 9070 XT GPU** for model training and local inference.

[ Data Ingestion ] ──> [ DuckDB (ETL) ] ──> [ PostgreSQL + pgvector ] ──> [ Ollama / FinBERT ] ──> [ Grafana UI ]
│                                             ▲
└─────────────── [ Apache Airflow ] ──────────┘


### 1. Data Ingestion & Storage (The Backbone)
*   **PostgreSQL & pgvector:** Serves as the primary operational database and Vector Store. High-dimensional embeddings generated from financial text are stored here for fast, semantic **RAG (Retrieval-Augmented Generation)**.
*   **DuckDB:** Utilized as an in-process analytical engine for high-performance, bliksemsnelle ETL processes, aggregating and transforming millions of raw financial datapoints before long-term storage.
*   **ElasticSearch:** Handles complex, full-text keyword indexing and search on unstructured financial news feeds.

### 2. Intelligence Layer (Reasoning over Prediction)
*   **Llama 3 (via Ollama):** Hosted locally to act as the core "Reasoning AI", evaluating the logical context of market events rather than making simple, linear trend predictions.
*   **FinBERT:** A specialized NLP model used to extract high-fidelity sentiment scores from dense financial jargon and headlines.

### 3. Orchestration & MLOps Discipline
*   **Apache Airflow:** Manages and schedules the entire end-to-end data lifecycle, ensuring complex DAGs run seamlessly without data loss.
*   **Docker:** Containerizes microservices to guarantee consistent deployment and environment isolation.
*   **MLflow:** Tracks model experiments, hyperparameter tuning, and lineage.
*   **Great Expectations:** Implements strict data quality testing at every pipeline stage to catch data drift or ingestion anomalies immediately.
*   **Prometheus & Grafana:** Provides full observability, tracking system health, pipeline latency, and model metrics via live dashboards.

---

## 🎯 Target Audience & Core USP
*   **The Modern Investor:** Designed for self-directed ETF investors (using platforms like Bolero, DEGIRO, Saxo) who need an objective, institutional-grade 'second opinion'.
*   **The USP:** While traditional platforms look backward at what *happened*, Rational Returns uses real-time sentiment analysis to decode *how the market feels*, democratizing tools previously restricted to hedge funds.

---

## 📈 Financial Viability & Scalability
*   **Asset-Light Model:** Zero inventory, minimal overhead, and near-zero marginal cost per new user.
*   **Year 1 Target:** On track for a lean break-even in Year 1 with a projected revenue of €6,032 based on a subscription model, operating with 100% equity and zero debt.

---

## 👨‍💻 About Me
I am a 2nd-year **Applied Computer Science** student at **HOGent**, specializing in AI, robust data architectures, and MLOps. 

*   **Looking for:** A high-end internship for the academic year **2026-2027** in the Paris AI ecosystem, focusing on Data Engineering, Database Optimization, or MLOps pipelines.
*   **Contact:** [www.linkedin.com/in/lennaert-de-schepper-b40649334] / [lennaert.de.schepper@gmail.com]
