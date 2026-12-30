"""Rebuild the self-contained dashboard.html by injecting ECharts + precomputed
analytics + state GeoJSON into app_template.html.

Usage:
  python backend/dashboard/build.py                        # uses echarts from frontend/node_modules
  python backend/dashboard/build.py path/to/echarts.min.js
"""
import sys, json
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
PROJECT = BACKEND.parent
tpl = (BACKEND / "dashboard" / "app_template.html").read_text()

# locate echarts.min.js
ech_path = Path(sys.argv[1]) if len(sys.argv) > 1 else (PROJECT / "frontend" / "node_modules" / "echarts" / "dist" / "echarts.min.js")
ech = ech_path.read_text()
data = (BACKEND / "data" / "processed" / "analytics_slim.json").read_text()
geo = (BACKEND / "data" / "reference" / "malaysia_states_slim.geojson").read_text()
html = tpl.replace("/*__ECHARTS__*/", ech).replace("__DATA__", data).replace("__GEO__", geo)
out = BACKEND / "dashboard" / "dashboard.html"
out.write_text(html)
print(f"wrote {out} ({out.stat().st_size/1048576:.2f} MB)")
