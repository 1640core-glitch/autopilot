#!/usr/bin/env python3
"""
指定した Issue が review になるのを待機するスクリプト
30秒間隔でステータスをチェック
review になったら Issue 情報を出力して終了
"""
import base64
import json
import os
import platform
import time
import sys
import io

import requests
from dotenv import load_dotenv

load_dotenv()

if platform.system() == "Windows":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

API_URL = os.getenv("ISSUES_API_URL", "")
API_USER = os.getenv("ISSUES_API_USER", "")
API_PASS = os.getenv("ISSUES_API_PASS", "")
INTERVAL = 30

def check(issue_id: int):
    try:
        sql = f"SELECT id, title, status, working_dir FROM issues WHERE id = {issue_id}"
        credentials = base64.b64encode(f"{API_USER}:{API_PASS}".encode()).decode()
        resp = requests.post(
            API_URL,
            headers={
                "Authorization": f"Basic {credentials}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data=f"sql={requests.utils.quote(sql)}",
            timeout=10,
        )
        if resp.status_code != 200:
            return None
        data = resp.json()
        if data.get('success') and data.get('data'):
            return data['data'][0]
    except Exception:
        pass
    return None

def main():
    if len(sys.argv) < 2:
        print("Usage: python poll-review.py <issue_id> [issue_id2] [issue_id3] ...")
        print("Example: python poll-review.py 888 889 890")
        sys.exit(1)

    issue_ids = [int(arg) for arg in sys.argv[1:]]
    print(f"Polling started (interval: {INTERVAL}s)")
    print(f"Watching issues: {issue_ids}")
    print("Waiting for review status...")

    while True:
        for issue_id in issue_ids:
            issue = check(issue_id)
            if issue is None:
                print(f"Warning: Issue #{issue_id} not found")
                continue

            if issue['status'] == 'review':
                print(f"\n=== REVIEW FOUND ===")
                print(f"ID: {issue['id']}")
                print(f"Title: {issue['title']}")
                print(f"Status: {issue['status']}")
                print(f"Dir: {issue['working_dir']}")
                print(f"====================")
                sys.exit(0)

        time.sleep(INTERVAL)

if __name__ == "__main__":
    main()
