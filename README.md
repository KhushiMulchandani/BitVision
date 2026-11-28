# BitVision

### Bitcoin price prediction and analytics platform
**Predict. Visualize. Decide.** Master crypto candles with AI.

![Status](https://img.shields.io/badge/status-in%20development-orange) ![Django](https://img.shields.io/badge/backend-Django%20REST-092E20) ![React](https://img.shields.io/badge/frontend-React-61DAFB)

> **Status:** under active completion (see [Roadmap](#roadmap)). Predictions are for learning and research, **not financial advice**.

## About

BitVision combines technical indicators, a stacked machine-learning ensemble and interactive charts to give a data-backed view of Bitcoin's next-day price. Three forecasters (Random Forest, XGBoost, LSTM) are combined by a Ridge meta-learner, served through a JWT-secured REST API and shown in a React dashboard with model comparison, backtesting and a paper-trading simulator.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React (Vite), Recharts, React Router |
| Backend | Django, Django REST Framework, SimpleJWT, django-filter |
| ML | scikit-learn (Random Forest, Ridge), XGBoost, TensorFlow/Keras (LSTM) |
| Data | SQLite, yfinance (BTC-USD OHLCV), Alternative.me (Fear & Greed Index) |

## Features

| Feature | Status |
|---|---|
| Price dashboard and candlestick chart | Built, auto-refresh pending |
| Fear & Greed sentiment panel | Done |
| Paper trading and portfolio | Done |
| JWT login | Done (registration pending) |
| Technical indicators on charts | Backend done, UI pending |
| Model comparison and backtest | UI built, real metrics pending |
| Next-day prediction with confidence range | In progress |
| Stacked Ridge ensemble | In progress |
| Admin retrain command | Planned |

## Getting started

**Prerequisites:** Python 3.11+, Node.js 20+, Git.

### 1. Backend

```bash
git clone <repository-url>
cd BitVision
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

cd backend
copy .env.example .env           # macOS/Linux: cp .env.example .env
# open .env and set DJANGO_SECRET_KEY (generate one with the command in .env.example)
python manage.py migrate
python manage.py createsuperuser
python manage.py ingest          # downloads BTC-USD OHLCV history
python manage.py compute_features
python manage.py runserver       # http://localhost:8000
```

### 2. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

### 3. Model files

Trained models are not in git. They are regenerated with `python manage.py retrain` (coming with the ML pipeline update) and saved to `<repo>/models`.

### Environment variables (`backend/.env`)

| Variable | Purpose | Example |
|---|---|---|
| `DJANGO_SECRET_KEY` | Django secret (required) | random string |
| `DJANGO_DEBUG` | Debug mode | `True` locally, `False` in production |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hosts | `localhost,127.0.0.1` |

## API

All responses are JSON in USD. Errors use `{"error": "...", "details": ...}`. List endpoints are paginated (`?page=`, `?page_size=` up to 1000).

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/register/` | no | `{username, email, password}` -> 201 `{user, access, refresh}` (10/hour) |
| POST | `/api/token/` | no | Login -> `{access, refresh}` (5/min) |
| POST | `/api/token/refresh/` | no | Rotate the refresh token (old one is blacklisted) |
| GET | `/api/me/` | yes | Current user |
| GET | `/api/price/?days=30` | no | OHLCV history, newest first (`?range=30d` also works) |
| GET | `/api/ohlcv/` | no | OHLCV; `start_date`, `end_date`, `days`, `ordering=-date` |
| GET | `/api/features/` | no | Indicators; same filters as `/ohlcv/` |
| GET | `/api/compare/` | no | Latest run metrics per model; naive baseline last (`is_baseline`) |
| GET | `/api/backtest/?model=stacked&days=30` | no | Predicted vs actual (all 4 models if `model` omitted) |
| GET | `/api/predict/` | no | Next-day prediction: price, range, direction, per-model breakdown, baseline, `stale` flag |
| GET | `/api/sentiment/` | no | Fear & Greed Index (cached 5 min) |
| GET/POST | `/api/portfolio/` | yes | Wallet; POST `{action: buy|sell, amount_usd}` |
| GET | `/api/trades/` | yes | Your trade history |
| GET/POST | `/api/alerts/` | yes | List (`?is_triggered=false`) / create `{target_price, direction}` |
| GET/PATCH/DELETE | `/api/alerts/<id>/` | yes | Editing a target re-arms the alert |

## Daily update

`python manage.py daily_update` runs ingest, compute_features, predict_tomorrow and check_alerts. It does not retrain.
Run it once a day after 00:30 UTC, when the previous daily candle is complete.
On Windows, use Task Scheduler with the action `E:\path\to\venv\Scripts\python.exe manage.py daily_update` and "Start in" set to the `backend` folder.
Retrain occasionally with `python manage.py retrain`.

## Roadmap

- [x] Django API: price, features, sentiment, JWT, paper trading
- [x] React UI: dashboard, login, portfolio, comparison, backtest pages
- [x] Notebooks: data cleaning, feature engineering, RF, XGBoost, Prophet, LSTM, evaluation
- [x] Safe setup: env-based secrets, UTF-8 requirements
- [ ] Real inference for all models in the backend
- [ ] Ridge stacked ensemble and a "tomorrow = today" baseline
- [ ] Real walk-forward evaluation, `retrain` command
- [ ] Real `/api/predict/`, registration, backend tests
- [ ] Frontend completion (indicators, protected routes, live refresh)
- [ ] Deployment and v1.0.0 release


## Credits

Group project, Semester 4, following Prof. Vishal Acharya's 21-day specification.

- Backend (Django REST API, data pipeline): Khushi Mulchandani
- Frontend (React UI): Nishtha  <!-- add surname/GitHub handle -->
- ML notebooks and the original Prophet experiment (`notebooks/05`, archived, not used in the app): <!-- add teammate name -->

## Contributing

Work on a branch per type of work (e.g. `ml/...`, `backend/...`, `frontend/...`), use Conventional Commits, and open a pull request into `main`.

## License

To be decided (add a `LICENSE` file at the repository root).
