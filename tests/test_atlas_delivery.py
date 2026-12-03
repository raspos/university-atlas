import json
import statistics
import pytest
from pathlib import Path
from types import SimpleNamespace

from ua import refresh

D = Path(__file__).resolve().parents[1] / 'web/public/data/atlas'


def load(name):
    return json.loads((D / name).read_text(encoding='utf-8'))


def test_coverage_matches_evaluated_and_excluded_population():
    coverage = load('coverage.json')
    ranking = load('ranking.json')
    excluded = load('excluded.json')
    rows = coverage['universities']
    keys = {i['key'] for i in coverage['indicators']}
    assert len(rows) == ranking['n'] + len(excluded)
    assert len({r['unit'] for r in rows}) == len(rows)
    assert {r['unit'] for r in rows if r['evaluated']} == {u['unit'] for u in ranking['univ']}
    assert {r['unit'] for r in rows if not r['evaluated']} == {u['unit'] for u in excluded}
    for row in rows:
        assert row['required'] == len(keys)
        assert row['available'] + len(row['missing']) == row['required']
        assert set(row['missing']) <= keys
        assert row['coverage'] == round(100 * row['available'] / row['required'], 2)
        if row['evaluated']:
            assert row['coverage'] == 100
        else:
            assert row['reason']


def test_reproducibility_declares_beta_and_real_model_population():
    versions, ranking, model = load('reproducibility.json'), load('ranking.json'), load('model.json')
    assert versions['status'] == 'beta'
    assert versions['evaluation_year'] == ranking['year'] == model['year']
    assert versions['required_indicators'] == len(model['indicators'])
    assert versions['evaluated_universities'] == ranking['n']
    assert len(versions['algorithm_sha256']) == 64
    assert all(len(s['sha256']) == 64 for s in versions['sources'])
    assert set(versions['models']) == set(model['models'])
    for entry in versions['models'].values():
        assert entry['n'] == ranking['n']
        assert entry['complete_cases_pct'] == 100


def test_refresh_stops_at_first_failure_without_publishing(monkeypatch):
    calls = []

    def run(command, **kwargs):
        calls.append(command)
        return SimpleNamespace(returncode=2)

    monkeypatch.setattr(refresh.subprocess, 'run', run)
    assert refresh.main(['--fetch-openalex', '--reparse']) == 2
    assert len(calls) == 1
    assert 'ua.parse_sources' in calls[0]


@pytest.mark.parametrize('key', ['consensus', 'equal', 'pca', 'entropy', 'objective', 'consensus_size'])
def test_every_model_is_reproducible_from_public_weights_and_z_values(key):
    model, ranking = load('model.json'), load('ranking.json')
    domains = {i['key']: i['domain'] for i in model['indicators']}
    spec = model['models'][key]
    raw = []
    for university in ranking['univ']:
        if spec['level'] == 'indicator':
            score = sum(spec['weights'][i] * university['z'][i] for i in domains)
        else:
            score = sum(weight * (university['size_z'] if domain == 'size' else statistics.mean(
                university['z'][i] for i, d in domains.items() if d == domain)) for domain, weight in spec['weights'].items())
        raw.append(score)
    mean, sd = statistics.mean(raw), statistics.pstdev(raw)
    order = sorted(range(len(raw)), key=lambda index: -raw[index])
    previous, rank = None, 0
    for position, index in enumerate(order, 1):
        value = round(raw[index], 9)
        if value != previous:
            rank = position
        assert ranking['univ'][index]['model_ranks'][key] == rank
        previous = value
    for value, university in zip(raw, ranking['univ']):
        assert abs(50 + 10 * (value - mean) / sd - university['model_scores'][key]) < 0.00500001


def test_refresh_plan_has_no_side_effects_or_remote_commands(monkeypatch):
    def unexpected(*args, **kwargs):
        raise AssertionError('plan executed a command')

    monkeypatch.setattr(refresh.subprocess, 'run', unexpected)
    assert refresh.main(['--plan']) == 0
    assert not any('git' in cmd or 'push' in cmd for cmd, cwd in refresh.commands(True))
