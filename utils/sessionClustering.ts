import type { SessionDetails, SessionEvent } from '@/types/session';

export type SessionSignature = string[];

export function buildSessionSignature(session: SessionDetails): SessionSignature {
  return (session.events ?? []).map((e) => e.type);
}

export type LcsResult = {
  length: number;
  alignedA: (string | null)[];
  alignedB: (string | null)[];
};

export function lcsDiff(a: SessionSignature, b: SessionSignature): LcsResult {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const alignedA: (string | null)[] = [];
  const alignedB: (string | null)[] = [];

  let i = n;
  let j = m;

  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      alignedA.unshift(a[i - 1]);
      alignedB.unshift(b[j - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      alignedA.unshift(a[i - 1]);
      alignedB.unshift(null);
      i--;
    } else {
      alignedA.unshift(null);
      alignedB.unshift(b[j - 1]);
      j--;
    }
  }

  while (i > 0) {
    alignedA.unshift(a[i - 1]);
    alignedB.unshift(null);
    i--;
  }
  while (j > 0) {
    alignedA.unshift(null);
    alignedB.unshift(b[j - 1]);
    j--;
  }

  return {
    length: dp[n][m],
    alignedA,
    alignedB,
  };
}

export function lcsSimilarity(a: SessionSignature, b: SessionSignature): number {
  if (!a.length && !b.length) return 1;
  const { length } = lcsDiff(a, b);
  const norm = Math.max(a.length, b.length);
  return norm === 0 ? 0 : length / norm;
}

export type SimilarSession = {
  session: SessionDetails;
  similarity: number;
  diff: LcsResult;
};

export function findSimilarSessions(
  target: SessionDetails,
  others: SessionDetails[],
  limit = 5,
): SimilarSession[] {
  const targetSig = buildSessionSignature(target);

  const scored: SimilarSession[] = others
    .filter((s) => s.id !== target.id)
    .map((session) => {
      const sig = buildSessionSignature(session);
      const diff = lcsDiff(targetSig, sig);
      const similarity = lcsSimilarity(targetSig, sig);
      return { session, similarity, diff };
    })
    .sort((a, b) => b.similarity - a.similarity);

  return scored.slice(0, limit);
}

