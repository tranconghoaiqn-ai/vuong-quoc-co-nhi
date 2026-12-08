/* Runs the computer's thinking off the main thread so the 3D board keeps moving. */
importScripts("chess.js", "engine.js");
self.onmessage = function (e) {
  var d = e.data, r = self.Engine.pick(d.state, d.side, d.opts);
  self.postMessage({ id: d.id, move: r.move, score: r.score, depth: r.depth, nodes: r.nodes });
};
