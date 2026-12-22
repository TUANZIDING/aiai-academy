#!/usr/bin/env python3
"""Build aiai AI资讯日报 issue + archive pages from daily JSON + 4 static images.
Images are embedded as base64 data URIs (repo push channel is text-only).
Usage: build_daily.py <daily.json> <assets_dir> <out_dir> <index.json>
assets_dir must contain hero-YYYYMMDD-web.webp, sig1/2/3-YYYYMMDD-web.webp
"""
import base64, html, json, pathlib, re, sys
from collections import defaultdict

CSS = """
:root{--turf:#1d5a3a;--turf2:#174a30;--navy:#14213d;--orange:#e8641b;--gold:#f2b134;--paper:#faf7f0;--ink:#1c2430;--mut:#5c6672;--line:#e3dccb;--varsity:"Arial Black","Helvetica Neue",Impact,"PingFang SC","Microsoft YaHei",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;line-height:1.65}
a{color:var(--turf)}
.top{background:linear-gradient(180deg,var(--navy),#0e1830);color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
.top a{color:#fff;text-decoration:none;font-weight:700;letter-spacing:.06em}.top span{opacity:.75;font-size:.85rem}
.wrap{max-width:880px;margin:0 auto;padding:24px 18px 60px}
.crumb{font-size:.85rem;color:var(--mut);letter-spacing:.08em}
.heroimg{position:relative;border-radius:18px;overflow:hidden;margin:12px 0 18px;box-shadow:0 18px 40px rgba(20,33,61,.25)}
.heroimg img{width:100%;aspect-ratio:16/8;object-fit:cover;display:block}
.heroimg .cap{position:absolute;left:0;right:0;bottom:0;padding:56px 26px 20px;color:#fff;background:linear-gradient(180deg,transparent,rgba(10,18,36,.88))}
.heroimg .k{font-size:.8rem;letter-spacing:.28em;color:var(--gold);font-weight:800}
.heroimg h1{margin:.25em 0 .3em;font-size:2rem;line-height:1.25;text-shadow:0 2px 14px rgba(0,0,0,.5)}
.heroimg p{margin:0;opacity:.94}
.score{display:flex;background:#111;border-radius:16px;padding:10px;box-shadow:0 14px 34px rgba(0,0,0,.25),inset 0 0 0 2px #2b2b2b;margin:0 0 18px;flex-wrap:wrap}
.score div{flex:1;min-width:110px;padding:8px 10px;color:#c9c2b4;font-size:.72rem;letter-spacing:.12em;text-align:center;border-right:1px solid #2c2c2c}
.score div:last-child{border-right:0}
.score b{font-family:Menlo,Consolas,monospace;font-size:1.9rem;color:var(--gold);text-shadow:0 0 12px rgba(242,177,52,.55);background:#000;border-radius:6px;padding:2px 10px;margin-bottom:6px;display:block}
.verdict{background:#fff;border-left:6px solid var(--orange);border-radius:12px;padding:16px 20px;margin-bottom:22px;box-shadow:0 2px 10px rgba(20,33,61,.06)}
.verdict b{color:var(--orange)}
h2.sec{display:flex;align-items:center;gap:12px;margin:30px 0 14px;font-size:1.25rem;color:var(--navy)}
.jn{font-family:var(--varsity);font-size:2.2rem;line-height:.9;color:transparent;-webkit-text-stroke:2px var(--orange);text-shadow:3px 3px 0 rgba(232,100,27,.18)}
.matrix{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.mcard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px}
.mcard .kind{font-weight:800;color:var(--turf);display:flex;justify-content:space-between}
.dots{color:var(--orange);letter-spacing:2px}
.mcard p{margin:.5em 0;font-size:.95rem}
.mcard .act{background:#eef3ea;border-radius:8px;padding:8px 10px;font-size:.88rem}
.sig{background:#fff;border:1px solid var(--line);border-radius:16px;margin-bottom:16px;overflow:hidden}
.sig .body{padding:18px 22px 20px}
.sig figure{margin:0;position:relative}
.sig figure img{width:100%;aspect-ratio:16/7;object-fit:cover;display:block}
.sig figcaption{position:absolute;right:10px;bottom:8px;background:rgba(10,18,36,.72);color:#fff;font-size:.72rem;border-radius:999px;padding:2px 10px}
.sig .meta{font-size:.8rem;color:var(--mut);letter-spacing:.06em;display:flex;gap:10px;flex-wrap:wrap}
.badge{background:var(--navy);color:#fff;border-radius:999px;padding:1px 10px;font-size:.75rem}
.badge.med{background:var(--turf)}.badge.oss{background:var(--orange)}
.sig h3{margin:.4em 0 .5em;font-size:1.2rem;color:var(--navy)}
.sig p{margin:.45em 0}
.sig .lab{font-weight:800;color:var(--turf)}
.sig .limits{background:#fdf0e9;border-radius:8px;padding:8px 12px;font-size:.92rem}
.sig .limits .lab{color:var(--orange)}
.src{display:inline-block;margin-top:8px;font-weight:700;text-decoration:none;border-bottom:2px solid var(--gold)}
.cand{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 20px}
.cand li{margin:.4em 0;word-break:break-all}
.risk{background:var(--navy);color:#fff;border-radius:14px;padding:16px 20px;margin-top:22px}
.risk b{color:var(--gold)}
.foot{font-size:.85rem;color:var(--mut);margin-top:18px;border-top:1px solid var(--line);padding-top:12px}
.month{display:flex;justify-content:space-between;align-items:baseline;margin:28px 0 10px}
.month h2{margin:0;color:var(--navy)}.month span{color:var(--mut);font-size:.9rem}
.issue{display:flex;gap:18px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 20px;margin-bottom:12px;text-decoration:none;color:inherit;align-items:center}
.issue:hover{border-color:var(--orange)}
.issue img.thumb{width:150px;aspect-ratio:16/10;object-fit:cover;border-radius:10px;flex:none}
.day{font-family:var(--varsity);font-size:2.4rem;line-height:1;color:transparent;-webkit-text-stroke:2px var(--turf);text-align:center;min-width:64px}
.day small{display:block;font-size:.75rem;-webkit-text-stroke:0;color:var(--mut);font-family:inherit;letter-spacing:.2em;margin-top:4px}
.issue h3{margin:0 0 4px;color:var(--navy);font-size:1.1rem}
.issue p{margin:0;color:var(--mut);font-size:.93rem}
.latest{background:var(--orange);color:#fff;border-radius:999px;font-size:.72rem;padding:2px 10px;vertical-align:middle;margin-left:8px}
@media(max-width:560px){.heroimg h1{font-size:1.45rem}.score b{font-size:1.4rem}.issue img.thumb{width:96px}}
"""

def esc(s): return html.escape(str(s), quote=True)
def datauri(path):
    return "data:image/webp;base64," + base64.b64encode(pathlib.Path(path).read_bytes()).decode()
def dots(strength): return {"强":"●●●","中":"●●○","弱":"●○○"}.get(strength,"●○○")

def badge(sig):
    t = sig["headline"] + sig["org"] + sig["region"]
    out = ""
    if any(k in t for k in ["眼筛","医疗","临床","FDA","筛查","诊断","细胞","综述"]):
        out += '<span class="badge med">医疗相关</span>'
    if "开源" in t or sig["source_type"] == "GitHub":
        out += '<span class="badge oss">开源</span>'
    return out

def build_issue(d, assets):
    date = d["date"]; ymd = date.replace("-","")
    sigs = d["signals"]
    tryable = sum(1 for s in sigs if not s["try_it"].startswith("暂不可用"))
    regions = len({s["region"] for s in sigs})
    hero = datauri(assets / f"hero-{ymd}-web.webp")
    matrix = "".join(
        f'<div class="mcard"><div class="kind">{esc(m["kind"])} <span class="dots">{dots(m["strength"])}</span></div>'
        f'<p>{esc(m["text"])}</p><div class="act">今天做：{esc(m["action"])}</div></div>'
        for m in d["matrix"])
    cards = []
    for s in sigs:
        fig = ""
        if s["no"] <= 3:
            img = assets / f'sig{s["no"]}-{ymd}-web.webp'
            if img.exists():
                fig = (f'<figure><img src="{datauri(img)}" alt="AI 生成示意图：{esc(s["headline"])}">'
                       f'<figcaption>AI 生成示意图</figcaption></figure>')
        cards.append(f'''<article class="sig">{fig}<div class="body">
<div class="meta"><span>{s["no"]:02d}</span><span>{esc(s["org"])}</span><span>事件日期 {esc(s["date"])}</span><span class="badge">{esc(s["source_type"])}</span>{badge(s)}<span>{esc(s["region"])}</span></div>
<h3>{esc(s["headline"])}</h3>
<p><span class="lab">发生了什么：</span>{esc(s["what"])}</p>
<p><span class="lab">对医生有什么用：</span>{esc(s["why_doctors"])}</p>
<p><span class="lab">怎么上手：</span>{esc(s["try_it"])}</p>
<p class="limits"><span class="lab">边界：</span>{esc(s["limits"])}</p>
<a class="src" href="{esc(s["source_url"])}" target="_blank" rel="noopener">原始来源：{esc(s["source_name"])} ↗</a>
</div></article>''')
    cand = "".join(f"<li>{esc(c)}</li>" for c in d["candidates"])
    return f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(date)}｜{esc(d["title"])} · aiai 学院 AI 资讯日报</title>
<meta name="description" content="{esc(d["lede"])}"><style>{CSS}</style></head><body>
<div class="top"><a href="../../index.html">aiai 人工智能学院</a><span>AI 资讯日报 · 给临床医生和医学生看的全球 AI 情报</span></div>
<div class="wrap">
<div class="crumb">AIAI 学院 / <a href="../../frontier-watch.html">前沿观察</a> / <a href="../daily.html">AI 资讯日报</a> / {esc(date)}</div>
<div class="heroimg"><img src="{hero}" alt="AI 生成示意图：本期头图">
<div class="cap"><div class="k">AGENT DAILY · 全球 AI 情报 · 医生版</div><h1>{esc(d["title"])}</h1><p>{esc(d["lede"])}</p></div></div>
<div class="score"><div><b>{len(sigs)}</b>本期信号</div><div><b>{tryable}</b>可动手试</div><div><b>{len(d["candidates"])}</b>候选观察</div><div><b>{regions}</b>覆盖区域</div></div>
<div class="verdict"><b>今日总判断：</b>{esc(d["verdict"])}</div>
<h2 class="sec"><span class="jn">01</span>今日四档 · 先看这四格</h2>
<div class="matrix">{matrix}</div>
<h2 class="sec"><span class="jn">02</span>本期信号 · 按重要性排</h2>
{''.join(cards)}
<h2 class="sec"><span class="jn">03</span>候选观察 · 没入选但值得留意</h2>
<ul class="cand">{cand}</ul>
<div class="risk"><b>本期提醒：</b>{esc(d["risk_note"])}</div>
<div class="foot">每条信号链接原始出处，事件日期以原文页为准；配图为 AI 生成示意图，不冒充截图与真实医学影像。涉及患者数据一律不进公共 AI；医疗条目不构成诊疗建议。<br><a href="../daily.html">← 回到日报归档</a></div>
</div></body></html>'''

def build_archive(index):
    # index: list of {date,title,lede,thumb(datauri or "")} newest first
    months = defaultdict(list)
    for it in index: months[it["date"][:7]].append(it)
    parts = []
    for i, ym in enumerate(sorted(months, reverse=True)):
        y, m = ym.split("-")
        parts.append(f'<div class="month"><h2>{y} 年 {int(m)} 月</h2><span>{len(months[ym])} 期</span></div>')
        for j, it in enumerate(months[ym]):
            latest = '<span class="latest">最新</span>' if i == 0 and j == 0 else ""
            thumb = f'<img class="thumb" src="{it["thumb"]}" alt="本期头图缩略">' if it.get("thumb") and i == 0 and j == 0 else ""
            day = it["date"][8:10]
            parts.append(f'''<a class="issue" href="daily/{it["date"]}.html">{thumb}<div class="day">{day}<small>{int(m)}月</small></div>
<div><h3>{esc(it["title"])}{latest}</h3><p>{esc(it["lede"])}</p></div></a>''')
    return f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI 资讯日报 · aiai 人工智能学院</title>
<meta name="description" content="给临床医生和医学生看的全球 AI 情报：只写能给出原始链接、实际打开核过的事。"><style>{CSS}</style></head><body>
<div class="top"><a href="../index.html">aiai 人工智能学院</a><span>AI 资讯日报 · 每日更新</span></div>
<div class="wrap">
<div class="crumb">AIAI 学院 / <a href="../frontier-watch.html">前沿观察</a> / AI 资讯日报</div>
<h1 style="color:var(--navy);margin:.3em 0 0">AI 资讯日报</h1>
<p style="color:var(--mut);margin:.2em 0 0">给临床医生和医学生看的全球 AI 情报：新模型、智能体、开源项目、医疗 AI。只写能给出原始链接、实际打开核过的事；未经临床验证的会写明。</p>
{''.join(parts)}
<div class="foot">配图为 AI 生成示意图。医疗条目不构成诊疗建议，结论请回原始来源核对。</div>
</div></body></html>'''

def main():
    daily_json, assets, out, index_path = map(pathlib.Path, sys.argv[1:5])
    d = json.loads(daily_json.read_text())
    date = d["date"]; ymd = date.replace("-","")
    (out / "frontier" / "daily").mkdir(parents=True, exist_ok=True)
    (out / "data" / "news").mkdir(parents=True, exist_ok=True)
    issue = build_issue(d, assets)
    (out / "frontier" / "daily" / f"{date}.html").write_text(issue)
    (out / "data" / "news" / f"daily-{date}.json").write_text(json.dumps(d, ensure_ascii=False, indent=1))
    index = json.loads(index_path.read_text()) if index_path.exists() else []
    thumb = datauri(assets / f"hero-{ymd}-web.webp")
    index = [it for it in index if it["date"] != date]
    index.append({"date": date, "title": d["title"], "lede": d["lede"], "thumb": thumb})
    index.sort(key=lambda x: x["date"], reverse=True)
    # only newest keeps thumb to bound archive size
    for k, it in enumerate(index):
        if k > 0: it["thumb"] = ""
    index_path.parent.mkdir(parents=True, exist_ok=True)
    index_path.write_text(json.dumps(index, ensure_ascii=False, indent=1))
    (out / "frontier" / "daily.html").write_text(build_archive(index))
    print(f"built frontier/daily/{date}.html ({len(issue)//1024} KB), daily.html, index {len(index)} issues")

if __name__ == "__main__":
    main()
