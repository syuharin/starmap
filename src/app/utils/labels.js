// ラベルの矩形を優先度の高い順に受け取り、先に採用したものと重ならないかどうかを同じ順で返す
export const findVisibleLabels = (rects) => {
  const accepted = [];
  return rects.map((rect) => {
    const overlaps = accepted.some(other =>
      rect.x < other.x + other.width && other.x < rect.x + rect.width &&
      rect.y < other.y + other.height && other.y < rect.y + rect.height
    );
    if (!overlaps) accepted.push(rect);
    return !overlaps;
  });
};
