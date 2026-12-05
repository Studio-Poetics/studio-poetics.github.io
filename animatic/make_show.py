#!/usr/bin/env python3
"""Build a Vitrine show from alignment.json (saved by align.html).
Usage: python3 make_show.py alignment.json frames_dir out.vitrine.json
frames_dir holds attract/ and step1/ .. step7/ folders of numbered PNGs (see capture.html).
If frames_dir/manifest.json has mode "layers" (capture.html "Per element"), one Vitrine layer per element is built
(all share the fitted quad), step cues start that step's elements together, connector comets get their own cues
(hop_*), and `attract` is added only if an attract/ folder exists. Vitrine itself is not modified. Canvas = the display size used during alignment (1:1 with
the Immersive Display Pro desktop). One layer, 4 corners = the print frame fitted by align.html."""
import json, sys, os, copy

SETTINGS = {"startupCue": "c_attract", "osc": {"enabled": False, "port": 7000}, "udp": {"enabled": True, "port": 7001},
  "tcp": {"enabled": False, "port": 7002}, "http": {"enabled": True, "port": 8080}, "httpToken": "", "artnetIn": False,
  "editPin": "", "preventSleep": True, "dailyRestart": "",
  "alerts": {"enabled": False, "webhookUrl": "", "smtpUrl": "", "smtpUser": "", "smtpPassword": "", "mailFrom": "", "mailTo": "", "lampHours": 0}}
BLEND0 = {"width": 0.0, "power": 2.0, "gamma": 2.2, "lift": 0.0}

def lay(i, corners, name):
    return {"id": i, "name": name, "corners": corners, "blendMode": "add", "crop": [0, 0, 0, 0], "softness": 0.0,
            "color": {"brightness": 0.0, "contrast": 1.0, "saturation": 1.0, "tint": [1, 1, 1]}, "audio": {"device": "", "volume": 1.0}}

def entry(mid, loop=False):
    return {"mediaId": mid, "opacity": 1.0, "playing": True, "looping": loop, "rate": 1.0, "restart": True}

def cue(cid, name, layers, follow=None):
    return {"id": cid, "name": name, "fadeMs": 150, "layers": layers, "follow": follow or {"mode": "none", "cueId": "", "afterMs": 0, "layerId": ""},
            "note": "", "color": 0, "colorRgb": [0, 0, 0]}

def slug(f): return f.replace("/", "__").replace("-", "_")

def layered(al, frames, man, out):
    """One layer + media per element folder. Each element joins the step whose start_s it follows; elements that
    start later than their step (connector comets, finale glint) are timeline clips with start_ms = delay."""
    corners = al["frameCornersPx"]; F = man["folders"]; fol = [f["folder"] for f in F]; info = {f["folder"]: f for f in F}
    fps = float(F[0]["fps"])
    media = [{"id": "m_" + slug(f), "name": f, "kind": "sequence", "path": os.path.abspath(os.path.join(frames, f)), "color": [1, 1, 1], "fps": fps} for f in fol]
    layers = [lay("l_" + slug(f), corners, f) for f in fol]
    starts = {}
    for i in range(1, 8):
        v = [info[f]["start_s"] for f in fol if f.startswith("%02d-" % i)]
        if v: starts[i] = min(v)
    cues = []; rules = []
    if "attract" in fol:
        cues.append(cue("c_attract", "attract", {"l_attract": entry("m_attract", True)}))
    members = {i: [] for i in starts}
    for f in fol:
        if f == "attract": continue
        st = info[f]["start_s"]; k = max((i for i in starts if starts[i] <= st + 1e-3), default=None)
        if k is not None: members[k].append(f)
    for i in sorted(starts):
        mine = members[i]; t0 = starts[i]
        now = [f for f in mine if info[f]["start_s"] - t0 < 1.0 / fps]
        late = [f for f in mine if f not in now]
        ls = {"l_" + slug(f): entry("m_" + slug(f)) for f in now}
        for f in fol:  # clear everything else so steps do not stack when jumped to
            if "l_" + slug(f) not in ls and not (f in late):
                ls["l_" + slug(f)] = {"mediaId": None, "opacity": 0.0, "playing": False, "looping": False, "rate": 1.0, "restart": False}
        longest = max(now, key=lambda f: info[f]["end_s"]) if now else None
        fol_ = {"mode": "mediaEnd", "cueId": "c_attract", "afterMs": 0, "layerId": "l_" + slug(longest)} if "attract" in fol and longest else None
        c = cue("c_step%d" % i, "step%d" % i, ls, fol_)
        c["clips"] = [{"id": "cl_" + slug(f), "layerId": "l_" + slug(f), "mediaId": "m_" + slug(f),
                       "startMs": int(round((info[f]["start_s"] - t0) * 1000)), "durationMs": 0, "fadeMs": 0, "opacity": 1.0, "looping": False} for f in late]
        if not c["clips"]: del c["clips"]
        cues.append(c)
        rules.append({"id": "r_step%d" % i, "name": "Touch step %d" % i, "enabled": True, "cooldownMs": 400,
                      "event": {"type": "udp", "pattern": "step%d" % i}, "conditions": [], "actions": [{"type": "go", "cueId": "c_step%d" % i}]})
    return media, layers, cues, rules

def main(a, frames, out):
    al = json.load(open(a)); W, H = al["canvas"]["width"], al["canvas"]["height"]
    mp = os.path.join(frames, "manifest.json")
    man = json.load(open(mp)) if os.path.exists(mp) else None
    if man and man.get("mode") == "layers":
        media, layers, cues, rules = layered(al, frames, man, out)
        return write(al, W, H, media, layers, cues, rules, out)
    names = ["attract"] + ["step%d" % i for i in range(1, 8)]
    media = [{"id": "m_" + n, "name": n, "kind": "sequence", "path": os.path.abspath(os.path.join(frames, n)), "color": [1, 1, 1], "fps": 30.0} for n in names]
    cues = []
    for n in names:
        loop = n == "attract"
        cues.append({"id": "c_" + n, "name": n, "fadeMs": 150, "layers": {"l_wall": {"mediaId": "m_" + n, "opacity": 1.0, "playing": True, "looping": loop, "rate": 1.0, "restart": True}},
            "follow": {"mode": "none", "cueId": "", "afterMs": 0, "layerId": ""}, "note": "", "color": 0, "colorRgb": [0, 0, 0]})
    # after a step clip ends, go back to attract (confirm the follow mode names in the Cues page of your build)
    for c in cues[1:]:
        c["follow"] = {"mode": "mediaEnd", "cueId": "c_attract", "afterMs": 0, "layerId": "l_wall"}
    rules = [{"id": "r_step%d" % i, "name": "Touch step %d" % i, "enabled": True, "cooldownMs": 400,
              "event": {"type": "udp", "pattern": "step%d" % i}, "conditions": [], "actions": [{"type": "go", "cueId": "c_step%d" % i}]} for i in range(1, 8)]
    layers = [lay("l_wall", al["frameCornersPx"], "Wall fx")]
    write(al, W, H, media, layers, cues, rules, out)

def write(al, W, H, media, layers, cues, rules, out):
    SET = dict(SETTINGS, startupCue="c_attract" if any(c["id"] == "c_attract" for c in cues) else cues[0]["id"])
    out_slice = {"id": "s1", "name": "Wall", "enabled": True, "locked": False, "viewport": {"x": 0, "y": 0, "w": 1, "h": 1},
        "region": {"x": 0, "y": 0, "w": float(W), "h": float(H)},
        "warp": {"cols": 3, "rows": 3, "points": [[0, 0], [.5, 0], [1, 0], [0, .5], [.5, .5], [1, .5], [0, 1], [.5, 1], [1, 1]]},
        "blend": {"left": BLEND0, "right": copy.deepcopy(BLEND0), "top": copy.deepcopy(BLEND0), "bottom": copy.deepcopy(BLEND0), "blackLift": 0.0, "liftFeather": 8.0},
        "color": {"brightness": 0.0, "contrast": 1.0, "gamma": 1.0, "gain": [1, 1, 1], "saturation": 1.0}, "masks": []}
    show = {"schema": 1, "id": "sand_to_mirror", "name": "Sand to Mirror wall", "canvas": {"width": W, "height": H, "background": [0, 0, 0]},
        "outputs": [{"id": "o1", "name": "Wall", "enabled": True, "display": {"by": "index", "index": 0, "name": ""}, "windowed": False,
            "windowBounds": {"x": 0.0, "y": 0.0, "w": 960.0, "h": 540.0}, "vsync": True, "deepColor": False, "machine": "", "slices": [out_slice]}],
        "media": media,
        "layers": layers,
        "cues": cues, "rules": rules, "variables": [], "devices": [], "serial": [], "settings": SET,
        "physics": {"enabled": False, "gravity": [0.0, 900.0], "keepInCanvas": False, "bodies": []}}
    json.dump(show, open(out, "w"), indent=1)
    print("wrote", out, "canvas", W, "x", H)

if __name__ == "__main__":
    if len(sys.argv) != 4: sys.exit(__doc__)
    main(*sys.argv[1:])
