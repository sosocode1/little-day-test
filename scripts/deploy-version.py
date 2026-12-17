"""Upload server/down/ (version.json + .htaccess) to keylil.com /public_html/down/ via SFTP.

새 버전을 낼 때: package.json 의 version 과 server/down/version.json 의 version 을 같이 올린 뒤
  npm.cmd run deploy:mvp      (게임 올리기)
  npm.cmd run deploy:version  (최신 버전 정보 올리기)
"""

from __future__ import annotations

import importlib.util
import posixpath
import time
from pathlib import Path

import paramiko

PROJECT_ROOT = Path(__file__).resolve().parent.parent
LOCAL_DIR = PROJECT_ROOT / "server" / "down"
REMOTE_DIR = "public_html/down"

# deploy-mvp.py 의 SFTP 설정 읽기 함수를 그대로 사용
_spec = importlib.util.spec_from_file_location("deploy_mvp", Path(__file__).with_name("deploy-mvp.py"))
_deploy_mvp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_deploy_mvp)


def main() -> None:
    files = [p for p in sorted(LOCAL_DIR.iterdir()) if p.is_file()]
    if not any(p.name == "version.json" for p in files):
        raise FileNotFoundError(f"{LOCAL_DIR / 'version.json'} 가 없어요.")

    cfg = _deploy_mvp.load_sftp_config()
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(cfg["SFTP_HOST"], port=int(cfg.get("SFTP_PORT", "22")),
                username=cfg["SFTP_USERNAME"], password=cfg["SFTP_PASSWORD"], timeout=20)
    try:
        sftp = ssh.open_sftp()
        try:
            _deploy_mvp.ensure_remote_dir(sftp, REMOTE_DIR)
            stamp = time.strftime("%Y%m%d_%H%M%S")
            for path in files:
                remote = posixpath.join(REMOTE_DIR, path.name)
                try:
                    sftp.stat(remote)
                    sftp.rename(remote, f"{remote}.bak_{stamp}")  # 기존 파일은 백업으로 남김
                except FileNotFoundError:
                    pass
                sftp.put(str(path), remote)
                print(f"Uploaded /{remote}")
        finally:
            sftp.close()
    finally:
        ssh.close()


if __name__ == "__main__":
    main()
