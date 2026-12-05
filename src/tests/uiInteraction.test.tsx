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
    expect(screen.getByText(/Live AI Tutor — Concept Grounded/)).toBeTruthy();

    // 5-Checkpoint Discovery Strip + Completed-Run Stepper & O(log n) vs O(n) Comparison
    expect(screen.getByText('Bounds (0..8)')).toBeTruthy();
    expect(screen.getByText('Count (3)')).toBeTruthy();
    expect(screen.getByText(/Binary Search: 3 inspections/)).toBeTruthy();
    expect(screen.getByText(/Linear Scan: 6 inspections/)).toBeTruthy();
    expect(screen.getByText(/Replay Solution Step: 3\/3/)).toBeTruthy();

    const resetButtons = screen.getAllByRole('button', {
      name: /Start New Run/i,
    });
    fireEvent.click(resetButtons[0]);

    expect(screen.getByText(/Turn 0\/3/)).toBeTruthy();
  });

  it('Appends zero-spoiler starter templates, shows live privacy shield on PII input, and submits with Ctrl+Enter', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        verdict: 'PARTIAL',
        actionTaken: 'HINT_1',
        detectedMisconception: 'INCOMPLETE_TRACE',
        verifiedSteps: {
          hasInitBounds: true,
          hasIter1Mid4: false,
          hasLowUpdate5: false,
          hasIter2Mid6: false,
          hasHighUpdate5: false,
          hasIter3Mid5: false,
          hasInspectedCount3: false,
        },
        tutorReply: 'Good start setting low and high bounds. Now compute mid.',
        evidenceSummary: '',
        nextStepRecommendation: '',
        modelUsed: 'gemini-3.5-flash-lite',
        latencyMs: 120,
        cacheStatus: 'MISS',
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'low=_, high=_' }));
    const textarea = screen.getByLabelText(
      /Explain how Binary Search finds 31 step by step/i,
    ) as HTMLTextAreaElement;
    expect(textarea.value).toBe('low=_, high=_');

    fireEvent.change(textarea, {
      target: { value: 'low=0, high=8 call +91 98765 43210' },
    });
    expect(
      screen.getByText(/Privacy shield: 1 personal detail\(s\) will be masked before sending/),
    ).toBeTruthy();

    fireEvent.keyDown(textarea, { key: 'Enter', ctrlKey: true });

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText(/Hint 1/)).toBeTruthy();
  });

  it('Supports click-to-pin scratchpad, optimistic evaluation skeleton, Trace Simulator, and Architecture & Card', async () => {
    let resolveFetch!: (val: unknown) => void;
    const pendingFetch = new Promise((resolve) => {
      resolveFetch = resolve;
    });
    const mockFetch = vi.fn().mockReturnValue(pendingFetch);
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    render(<App />);

    // 1. Click-to-pin scratchpad
    fireEvent.click(screen.getByRole('button', { name: 'Pin low' }));
    fireEvent.click(screen.getByRole('button', { name: /Pin low at index 0, value 3/i }));
    fireEvent.click(screen.getByRole('button', { name: /Insert Pins to Draft/i }));

    const textarea = screen.getByLabelText(
      /Explain how Binary Search finds 31 step by step/i,
    ) as HTMLTextAreaElement;
    expect(textarea.value).toContain('low=0');

    fireEvent.click(screen.getByRole('button', { name: /Clear Pins/i }));
    expect(screen.queryByRole('button', { name: /Insert Pins to Draft/i })).toBeNull();

    // 2. Optimistic turn skeleton at 0ms
    fireEvent.click(screen.getByRole('button', { name: /Check My Reasoning/i }));
    expect(screen.getByText(/Evaluating against Concept Card/i)).toBeTruthy();

    resolveFetch({
      ok: true,
      status: 200,
      json: async () => ({
        verdict: 'PARTIAL',
        actionTaken: 'HINT_1',
        detectedMisconception: 'INCOMPLETE_TRACE',
        verifiedSteps: {
          hasInitBounds: false,
          hasIter1Mid4: false,
          hasLowUpdate5: false,
          hasIter2Mid6: false,
          hasHighUpdate5: false,
          hasIter3Mid5: false,
          hasInspectedCount3: false,
        },
        tutorReply: 'Now set high = 8 as well.',
        evidenceSummary: '',
        nextStepRecommendation: '',
        modelUsed: 'gemini-3.5-flash-lite',
        latencyMs: 95,
        cacheStatus: 'MISS',
      }),
    });

    await waitFor(() => {
      expect(screen.getByText('Now set high = 8 as well.')).toBeTruthy();
    });

    // 3. Switch to Trace Simulator (Section F)
    fireEvent.click(screen.getByRole('tab', { name: /Trace Simulator/i }));
    await waitFor(() => {
      expect(screen.getByText(/Section F Concept Card Trace Simulator/i)).toBeTruthy();
    });
    expect(screen.getAllByText(/\[1, 4, 7, 10, 13\]/).length).toBeGreaterThan(0);

    // 4. Switch to Architecture & Card and run 6 verification checks
    fireEvent.click(screen.getByRole('tab', { name: /Architecture & Card/i }));
    await waitFor(() => {
      expect(screen.getByText(/Live 3-Turn Socratic State Machine/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Run 6 Verification Checks/i }));
    expect(screen.getAllByText(/^PASS ·/).length).toBe(6);

    // 5. Switch back to Study Bench and verify turn state persisted
    fireEvent.click(screen.getByRole('tab', { name: /Study Bench/i }));
    await waitFor(() => {
      expect(screen.getByText('Now set high = 8 as well.')).toBeTruthy();
    });
  });
});
