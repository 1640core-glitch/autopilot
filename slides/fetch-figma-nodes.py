#!/usr/bin/env python3
"""Fetch Figma node data for slides 23-43 and save as context JSONs."""
import json
import time
import urllib.parse
import requests
import warnings
warnings.filterwarnings("ignore")

FILE_KEY = "oyf9K5VQ6JuFExs1qcok4w"
FIGMA_TOKEN = "figd_b0TgJQ1yGoBPCztfQRF3NUZHWf973KCFKo1hSIy8"
HEADERS = {"X-Figma-Token": FIGMA_TOKEN}

SLIDE_NODES = {
    23: "244:381493",
    24: "244:439739",
    25: "244:381556",
    26: "244:381642",
    27: "244:381728",
    28: "244:381780",
    29: "244:419209",
    30: "244:419317",
    31: "307:648081",
    32: "244:419010",
    33: "244:419057",
    34: "244:419163",
    35: "244:443274",
    36: "301:472531",
    37: "307:476107",
    38: "307:576881",
    39: "307:580367",
    40: "307:583810",
    41: "307:587490",
    42: "307:591062",
    43: "307:606763",
}

DATA_DIR = "/Users/nakamuratsubasa/Desktop/hellas-main/slides/data"

def fetch_batch(node_ids):
    ids_param = ",".join(urllib.parse.quote(nid, safe="") for nid in node_ids)
    url = f"https://api.figma.com/v1/files/{FILE_KEY}/nodes?ids={ids_param}"
    resp = requests.get(url, headers=HEADERS, timeout=60)
    resp.raise_for_status()
    return resp.json()

def main():
    batch_size = 5
    slide_nums = sorted(SLIDE_NODES.keys())

    for i in range(0, len(slide_nums), batch_size):
        batch_slides = slide_nums[i:i + batch_size]
        batch_nodes = [SLIDE_NODES[s] for s in batch_slides]
        print(f"Fetching slides {batch_slides}...")

        data = fetch_batch(batch_nodes)
        nodes = data.get("nodes", {})

        for slide_num in batch_slides:
            node_id = SLIDE_NODES[slide_num]
            node_data = nodes.get(node_id)
            if not node_data:
                print(f"  WARNING: No data for slide-{slide_num:02d} ({node_id})")
                continue

            document = node_data.get("document")
            if not document:
                print(f"  WARNING: No document for slide-{slide_num:02d}")
                continue

            children_count = len(document.get("children", []))
            out_path = f"{DATA_DIR}/slide-{slide_num:02d}-context.json"
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(document, f, ensure_ascii=False, indent=2)
            print(f"  slide-{slide_num:02d}: {children_count} top-level children → {out_path}")

        if i + batch_size < len(slide_nums):
            time.sleep(0.5)

    print("Done.")

if __name__ == "__main__":
    main()
