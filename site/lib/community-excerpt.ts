export function openingSentence(text:string) {
  // A dot after a number can belong to a date or decimal in these readings.
  const ending=/[^\d\s][.!?。！？](?=\s|$)/.exec(text);
  return ending ? text.slice(0,ending.index+ending[0].length) : text;
}
