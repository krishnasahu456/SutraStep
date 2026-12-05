// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { SAMPLE_PRESETS } from '../data/conceptCard';

describe('SutraStep Interactive Study Bench UI', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('Completes Preset 3 via mocked /api/tutor, renders Demonstrated Understanding, and resets cleanly', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        verdict: 'CORRECT',
        actionTaken: 'SUMMARY_CORRECT',
        detectedMisconception: 'NONE',
        verifiedSteps: {
          hasInitBounds: true,
          hasIter1Mid4: true,
          hasLowUpdate5: true,
          hasIter2Mid6: true,
          hasHighUpdate5: true,
          hasIter3Mid5: true,
          hasInspectedCount3: true,
        },
        tutorReply:
          'Excellent trace from low = 0, high = 8 through mid = 4 -> 6 -> 5.',
        evidenceSummary:
          'Turn 1 trace verified all three midpoints, boundary updates, index 5, and 3 inspected elements.',
        nextStepRecommendation:
          'Try tracing an absent target such as 6 in [1, 4, 7, 10, 13].',
        modelUsed: 'gemini-3.5-flash-lite',
        latencyMs: 245,
        cacheStatus: 'MISS',
      }),
    });

    globalThis.fetch = mockFetch as unknown as typeof fetch;

    render(<App />);

    const presetBtn = screen.getByRole('button', {
      name: /Preset 3: Complete Trace/i,
    });
    fireEvent.click(presetBtn);

    const textarea = screen.getByLabelText(
      /Explain how Binary Search finds 31 step by step/i,
    ) as HTMLTextAreaElement;
    expect(textarea.value).toBe(SAMPLE_PRESETS[2].text);

    const submitBtn = screen.getByRole('button', {
      name: /Check My Reasoning/i,
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Demonstrated Understanding')).toBeTruthy();
    });

    expect(screen.getAllByText(/Turn 1\/3/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Live Gemini AI/)).toBeTruthy();

    const resetButtons = screen.getAllByRole('button', {
      name: /Start New Run/i,
    });
    fireEvent.click(resetButtons[0]);

    expect(screen.getByText(/Turn 0\/3/)).toBeTruthy();
  });
});
