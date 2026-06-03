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

## 📊 Flow & Architectuur

<table width="100%" style="border-collapse: collapse; border: none; font-family: sans-serif;">
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="display: inline-block; width: 40%; background-color: #1e293b; color: #f8fafc; padding: 12px; border-radius: 6px; border: 1px solid #475569; font-weight: bold; margin-right: 5%;">
        🌐 Krantenkoppen / Reddit<br><span style="font-size: 11px; font-weight: normal; color: #94a3b8;">Social & News Scrapers</span>
      </div>
      <div style="display: inline-block; width: 40%; background-color: #1e293b; color: #f8fafc; padding: 12px; border-radius: 6px; border: 1px solid #475569; font-weight: bold;">
        📈 Stock Koersen (yfinance)<br><span style="font-size: 11px; font-weight: normal; color: #94a3b8;">Market Data Ingest</span>
      </div>
    </td>
  </tr>
  <tr><td colspan="2" align="center" style="color: #3b82f6; font-size: 20px; padding: 0;">⬇️</td></tr>
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="width: 88%; background-color: #1e3a8a; color: #eff6ff; padding: 15px; border-radius: 8px; border: 2px solid #3b82f6; font-weight: bold; text-align: left;">
        ⚙️ Apache Airflow Orchestration
        <ul style="margin: 5px 0 0 20px; font-size: 12px; font-weight: normal; color: #bfdbfe; list-style-type: square;">
          <li>Beheert de timing en afhankelijkheden van alle scrapers & pipelines</li>
          <li>Data Quality Validatie via <b>Great Expectations</b></li>
        </ul>
      </div>
    </td>
  </tr>
  <tr><td colspan="2" align="center" style="color: #3b82f6; font-size: 20px; padding: 0;">⬇️</td></tr>
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="width: 88%; background-color: #064e3b; color: #ecfdf5; padding: 15px; border-radius: 8px; border: 2px solid #10b981; font-weight: bold; text-align: left;">
        💾 DuckDB / Local Parquet Storage (OLAP Engine)
        <ul style="margin: 5px 0 0 20px; font-size: 12px; font-weight: normal; color: #a7f3d0; list-style-type: square;">
          <li>In-process analytische queries: Filtert, verwerkt en aggregeert ruwe data lokaal</li>
          <li>ML Experiment Tracking & Data Versioning via <b>MLflow / DVC</b></li>
        </ul>
      </div>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" style="color: #a855f7; font-size: 20px; padding: 0;">⬇️ <span style="font-size: 11px; color: #64748b; font-weight: bold;">[Textuele Data]</span></td>
    <td width="50%" align="center" style="color: #0ea5e9; font-size: 20px; padding: 0;">⬇️ <span style="font-size: 11px; color: #64748b; font-weight: bold;">[Time-Series Data]</span></td>
  </tr>
  <tr>
    <td align="center" style="padding: 10px; vertical-align: top;">
      <div style="width: 85%; background-color: #2e1065; color: #faf5ff; padding: 12px; border-radius: 6px; border: 1px solid #a855f7; font-weight: bold; text-align: left; height: 90px;">
        🧠 NLP Pre-processor
        <div style="font-size: 12px; font-weight: normal; color: #e9d5ff; margin-top: 5%;">
          • Model: <b>FinBERT</b> sentiment-analysis<br>
          • Genereert dagsentiment scores & embeddings
        </div>
      </div>
    </td>
    <td align="center" style="padding: 10px; vertical-align: top;">
      <div style="width: 85%; background-color: #0c4a6e; color: #f0f9ff; padding: 12px; border-radius: 6px; border: 1px solid #0ea5e9; font-weight: bold; text-align: left; height: 90px;">
        📊 Time-series Ingest
        <div style="font-size: 12px; font-weight: normal; color: #bae6fd; margin-top: 5%;">
          • Benchmark vergelijking (S&P 500)<br>
          • Thema- & sectorafzondering van stock-data
        </div>
      </div>
    </td>
  </tr>
  <tr>
    <td align="center" style="color: #10b981; font-size: 20px; padding: 0;">⬇️</td>
    <td align="center" style="color: #10b981; font-size: 20px; padding: 0;">⬇️</td>
  </tr>
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="width: 88%; background-color: #111827; border: 2px solid #10b981; border-radius: 8px; padding: 12px; text-align: left;">
        <span style="color: #10b981; font-weight: bold; font-size: 14px;">🗄️ De Drie Specialistische Database Engines</span>
        <div style="margin-top: 10px; display: flex; justify-content: space-between; font-size: 11px; color: #f3f4f6;">
          <div style="width: 31%; background: #1f2937; padding: 8px; border-radius: 4px; border: 1px solid #374151;"><b>1. ElasticSearch</b><br><span style="color:#9ca3af;">Full-text search engine & text knowledge base</span></div>
          <div style="width: 31%; background: #1f2937; padding: 8px; border-radius: 4px; border: 1px solid #374151;"><b>2. pgvector / Qdrant</b><br><span style="color:#9ca3af;">Vector database voor LLM context (RAG memory)</span></div>
          <div style="width: 31%; background: #1f2937; padding: 8px; border-radius: 4px; border: 1px solid #374151;"><b>3. TimescaleDB</b><br><span style="color:#9ca3af;">Geoptimaliseerde time-series voor market history</span></div>
        </div>
        <div style="margin-top: 12px; background-color: #020617; border: 1px dashed #10b981; padding: 10px; border-radius: 6px; font-size: 13px; font-weight: bold; color: #f8fafc; text-align: center;">
          🔒 4. PostgreSQL (Source of Truth) — Relational Core (Users, Portfolios, Bots, Watchlists)
        </div>
      </div>
    </td>
  </tr>
  <tr><td colspan="2" align="center" style="color: #f59e0b; font-size: 20px; padding: 0;">⬇️</td></tr>
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="width: 88%; background-color: #7c2d12; color: #fff7ed; padding: 12px; border-radius: 8px; border: 2px solid #ea580c; font-weight: bold; text-align: center;">
        ⚡ FastAPI Backend Application (PaperTrader Core Engine)
        <div style="font-size: 11px; font-weight: normal; color: #ffedd5; margin-top: 4px;">
          Handelt JWT auth, bot administratie, transactie-orders en watchlists af
        </div>
      </div>
    </td>
  </tr>
  <tr><td colspan="2" align="center" style="color: #8b5cf6; font-size: 20px; padding: 0;">⬇️ ⬆️ <span style="font-size: 11px; color: #64748b; font-weight: bold;">[RAG Context Injection & Reasoning Return]</span></td></tr>
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="width: 88%; background-color: #4c1d95; color: #f5f3ff; padding: 12px; border-radius: 8px; border: 2px solid #8b5cf6; font-weight: bold; text-align: left;">
        🤖 Intelligence Layer (Ollama / Local LLM)
        <div style="font-size: 12px; font-weight: normal; color: #ddd6fe; margin-top: 4px;">
          • <b>Agentic Core:</b> Draait Llama 3 lokaal op de GPU via Ollama.<br>
          • <b>Output Structure:</b> Genereert een transparant <b>Reasoning Log</b> met een diepe <b>Justification</b> waarom een specifieke trade voor de lange termijn (LT) geinitieerd moet worden.
        </div>
      </div>
    </td>
  </tr>
  <tr><td colspan="2" align="center" style="color: #f59e0b; font-size: 20px; padding: 0;">⬇️ <span style="font-size: 11px; color: #64748b; font-weight: bold;">[REST API Endpoints]</span></td></tr>
  <tr>
    <td colspan="2" align="center" style="padding: 10px;">
      <div style="width: 88%; background-color: #fff; color: #0f172a; padding: 15px; border-radius: 8px; border: 2px solid #f59e0b; font-weight: bold; text-align: center; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
        🖥️ Next.js + React Frontend Dashboard
        <div style="font-size: 12px; font-weight: normal; color: #334155; margin-top: 4px;">
          UI aangedreven door <b>Shadcn/ui & MagicUI</b> • Grafische analyses via <b>Recharts</b> (Interactieve marktkoersen verrijkt met gekleurde FinBERT sentiment-stippen & LLM Justification popups)
        </div>
      </div>
    </td>
  </tr>
</table>

### 🔍 Observability Layer
**Prometheus & Grafana** draaien in een geïsoleerde containeromgeving en monitoren continu de gezondheid van alle database-engines, de doorloop van Airflow DAGs en de performance/latency van de FastAPI endpoints op de achtergrond.