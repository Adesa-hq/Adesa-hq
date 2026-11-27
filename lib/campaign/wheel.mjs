export function wheelRotation(index, count, turns = 6) {
  if (!Number.isInteger(index) || index < 0 || index >= count)
    throw new Error("Award is missing from wheel");
  // Wedges begin at 12 o'clock, clockwise. Rotate the centre of the selected wedge to the fixed pointer.
  return turns * 360 + 360 - (index + 0.5) * (360 / count);
}
export function wrapLabel(label, width = 19) {
  return label.split(" ").reduce((lines, word) => {
    if (!lines.length || lines.at(-1).length + word.length + 1 > width)
      lines.push(word);
    else lines[lines.length - 1] += ` ${word}`;
    return lines;
  }, []);
}
