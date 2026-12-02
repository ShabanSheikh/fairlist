from __future__ import annotations

from fairlist_worker.extract import should_mass_drop_quarantine


def test_mass_drop_guard_threshold():
    assert not should_mass_drop_quarantine(10, 4, threshold=0.5)
    assert should_mass_drop_quarantine(10, 6, threshold=0.5)
    assert not should_mass_drop_quarantine(0, 5)