/** 받침에 맞는 조사. 영문·숫자는 읽는 소리로 판단 (L·M·N·R, 0·1·3·6·7·8은 받침 있음) */
export function josa(word: string, withFinal: string, without: string) {
  const last = [...word.replace(/\s*[(（][^)）]*[)）]\s*$/, '')].reverse().find((ch) => /[0-9A-Za-z가-힣]/.test(ch));
  if (!last) return `${withFinal}(${without})`;
  const c = last.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 ? withFinal : without;
  return /[lmnrLMNR013678]/.test(last) ? withFinal : without;
}
