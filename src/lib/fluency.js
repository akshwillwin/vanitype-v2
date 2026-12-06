// Oral reading fluency as words correct per minute (WCPM), placed against
// India's own yardsticks:
//   NIPUN Bharat mission goals: Class 2 reads 45-60 WCPM, Class 3 reads 60+.
//   NCERT Foundational Learning Study (FLS 2022): Grade 3 global minimum
//   proficiency starts at about 35 WCPM (35-53 English, 35-54 Hindi).
// The goals are set for grade-level text in the child's own language, so the
// band is indicative, not a formal assessment.

export const BANDS = [
  { id: 'build', min: 0, label: 'Building fluency', note: 'Below the Grade 3 minimum of 35 WCPM (FLS 2022).' },
  { id: 'gmp', min: 35, label: 'Grade 3 minimum', note: 'At the Grade 3 minimum proficiency band of 35-53 WCPM (FLS 2022).' },
  { id: 'c2', min: 45, label: 'NIPUN Class 2 goal', note: 'Inside the NIPUN Bharat goal for Class 2: 45-60 WCPM.' },
  { id: 'c3', min: 60, label: 'NIPUN Class 3 goal', note: 'Meets the NIPUN Bharat goal for Class 3: 60+ WCPM.' },
];

// Words read correctly (self-corrections count, words given by a hint do
// not) per minute of reading.
export const wcpm = (correctWords, seconds) => (seconds > 0 ? Math.round((correctWords / seconds) * 60) : 0);

export function band(w) {
  let b = BANDS[0];
  for (const x of BANDS) if (w >= x.min) b = x;
  return b;
}

export const atGoal = (w) => w >= 45;
