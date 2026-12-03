"""한 명령으로 식별·산출·감사·로컬 데이터 교체·테스트·웹 빌드. 공개 작업 없음."""
import argparse
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone
import hashlib
import json

from . import config


def commands(fetch_openalex=False, parse_groups=None):
    result = []
    if parse_groups is None or parse_groups:
        result.append(([sys.executable, '-m', 'ua.parse_sources'] + (parse_groups or []), config.ROOT))
    result.append(([sys.executable, '-m', 'ua.identity'], config.ROOT))
    if fetch_openalex:
        result.append(([sys.executable, '-m', 'ua.fetch_openalex'], config.ROOT))
    result.extend((([sys.executable, '-m', module], config.ROOT)
                   for module in ['ua.build_release', 'ua.publish']))
    result.append(([sys.executable, '-m', 'pytest', '-q', 'tests'], config.ROOT))
    npm = ['cmd.exe', '/d', '/c', 'npm'] if os.name == 'nt' else ['npm']
    result.append((npm + ['run', 'test'], config.ROOT / 'web'))
    result.append((npm + ['run', 'build'], config.ROOT / 'web'))
    return result


def parse_plan(force=False):
    """입력 파일과 파서가 같으면 검증된 정제본을 재사용한다."""
    groups = {
        'ror': ([config.RAW_BIG / 'ror/ror-v2.16.zip'], ['ror.json']),
        'leiden': ([config.RAW_BIG / 'leiden/LR2026.xlsx'], ['leiden_2026.json']),
        'arwu': (list((config.RAW_SMALL / 'arwu').rglob('*.json')), ['arwu_gras.json', 'arwu_overall.json']),
        'cwur': (list((config.RAW_SMALL / 'cwur').glob('*.html')), ['cwur.json']),
        'the': (list((config.RAW_SMALL / 'the').glob('*.json')), ['the.json']),
        'academyinfo': (list((config.RAW_SMALL / 'academyinfo_trend').rglob('*.xlsx')), ['academyinfo_schools.json', 'academyinfo_values.json']),
    }
    state_path = config.RAW_SMALL / '.parse_state.json'
    previous = json.loads(state_path.read_text(encoding='utf-8')) if state_path.exists() else {}
    parser_hash = hashlib.sha256((config.ROOT / 'pipeline/ua/parse_sources.py').read_bytes()).hexdigest()
    state = {'parser_sha256': parser_hash, 'groups': {}}
    pending = []
    for name, (inputs, output_names) in groups.items():
        present = sorted((path for path in inputs if path.is_file()), key=str)
        fingerprint = [[str(path), path.stat().st_size, path.stat().st_mtime_ns] for path in present]
        outputs = [config.CLEAN / name for name in output_names]
        complete = all(path.is_file() for path in outputs) and bool(present) and len(present) == len(inputs)
        if previous:
            fresh = complete and previous.get('parser_sha256') == parser_hash and previous.get('groups', {}).get(name) == fingerprint
        else:
            # 기존 자료의 첫 도입은 원자료보다 새로 생성된 정제본을 재사용한다.
            fresh = complete and min(path.stat().st_mtime_ns for path in outputs) >= max(path.stat().st_mtime_ns for path in present)
        state['groups'][name] = fingerprint
        if force or not fresh:
            pending.append(name)
    return pending, state_path, state


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch-openalex', action='store_true', help='OpenAlex 미수집 집계를 먼저 수집(키는 환경변수)')
    parser.add_argument('--plan', action='store_true', help='명령만 표시하고 실행하지 않음')
    parser.add_argument('--snapshot-date', default=datetime.now(timezone(timedelta(hours=9))).date().isoformat(),
                        help='스냅샷 날짜 YYYY-MM-DD(기본: 한국시간 오늘)')
    parser.add_argument('--reparse', action='store_true', help='입력이 같아도 전체 원자료를 강제로 다시 정제')
    args = parser.parse_args(argv)
    root = config.ROOT.resolve()
    for relative in ['data/staging', 'data/release_prev', 'web/public/data', 'web/public/data.new', 'web/dist']:
        if not (root / relative).resolve().is_relative_to(root):
            raise RuntimeError('갱신 경로가 저장소 밖을 가리킵니다: ' + relative)
    datetime.strptime(args.snapshot_date, '%Y-%m-%d')
    env = {**os.environ, 'PYTHONPATH': str(root / 'pipeline'), 'PYTHONIOENCODING': 'utf-8', 'PYTHONUNBUFFERED': '1', 'UA_SNAPSHOT_DATE': args.snapshot_date}
    pending, state_path, state = (None, None, None) if args.plan else parse_plan(args.reparse)
    if not args.plan:
        print('정제 대상:', ', '.join(pending) or '없음(변경 없는 입력의 정제본 재사용)', flush=True)
        if not pending:
            state_path.write_text(json.dumps(state, ensure_ascii=False), encoding='utf-8')
    for command, cwd in commands(args.fetch_openalex, pending):
        print('갱신 단계:', ' '.join(command), flush=True)
        if not args.plan:
            completed = subprocess.run(command, cwd=cwd, env=env)
            if completed.returncode:
                print('실패한 단계에서 중단했습니다. 공개·커밋·푸시는 실행하지 않습니다.', flush=True)
                return completed.returncode
            if 'ua.parse_sources' in command:
                state_path.write_text(json.dumps(state, ensure_ascii=False), encoding='utf-8')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
