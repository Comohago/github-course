function validateUsername(value) {
  if (Array.from(value).length < 5) {
    return "length";
  }

  if (!/\d/.test(value)) {
    return "digit";
  }

  if (!/[^\p{L}\p{N}]/u.test(value)) {
    return "special";
  }

  return null;
}
