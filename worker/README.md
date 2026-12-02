# FairList ingestion worker

Python crawler for indexed vacancy sources. See repo root `docker-compose.yml` for local run.

```bash
uv venv && uv pip install -e ".[dev]"
python -m fairlist_worker once
```