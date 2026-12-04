"""검증 통과한 staging 만 web/public/data 로 옮긴다. 실패하면 기존 배포본을 그대로 둔다."""
import shutil, sys
from . import config, validate


def main():
    code = validate.main(check_urls="--no-urls" not in sys.argv)
    if code != 0:
        print("검증 실패 — 배포 데이터는 바꾸지 않음")
        return code
    from .atlas_audit import audit_release
    audit, _ = audit_release(config.DATA / "staging")
    audit.save(config.DATA / "review/atlas_audit_pre_publish.json")
    audit.require_pass()
    dst = config.RELEASE
    tmp = dst.with_name("data.new")
    if tmp.exists():
        shutil.rmtree(tmp)
    shutil.copytree(config.DATA / "staging", tmp)
    old = config.DATA / "release_prev"   # 이전 배포본 백업(웹 빌드에 섞이지 않게 public 밖)
    if old.exists():
        shutil.rmtree(old)
    if dst.exists():
        dst.rename(old)
    tmp.rename(dst)
    print("배포 데이터 갱신:", dst)
    return 0


if __name__ == "__main__":
    sys.exit(main())
