/** 提交信息规范：Conventional Commits（feat: / fix: / chore: …） */
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 100],
    "body-max-line-length": [0, "always", Infinity]
  }
};
