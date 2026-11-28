const CODE_LIKE_PATTERNS = [
  /;\s*$/m,
  /=>/,
  /^\s*(const|let|var|function|class|if|for|while|switch|return|import|export)\b/m,
  /<\/?[A-Za-z][\w.]*[^>]*>/,
];

const IGNORE_PATTERNS = [
  /^\s*eslint-/,
  /^\s*prettier-/,
  /^\s*@ts-/,
  /^\s*TODO\b/i,
  /^\s*FIXME\b/i,
  /^\s*NOTE\b/i,
  /^\s*@(param|returns|type|typedef|example|see|deprecated|throws)\b/,
  /^\s*https?:\/\//,
  /^\s*!/,
];

function looksLikeCode(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (IGNORE_PATTERNS.some((pattern) => pattern.test(trimmed))) return false;
  return CODE_LIKE_PATTERNS.some((pattern) => pattern.test(trimmed));
}

const noCommentedCode = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow blocks of commented-out code left in the codebase.",
    },
    schema: [],
    messages: {
      commentedCode:
        "This comment looks like commented-out code. Remove dead code instead of leaving it commented.",
    },
  },
  create(context) {
    return {
      Program() {
        const comments = context.sourceCode.getAllComments();
        for (const comment of comments) {
          if (looksLikeCode(comment.value)) {
            context.report({ node: comment, messageId: "commentedCode" });
          }
        }
      },
    };
  },
};

export default noCommentedCode;
