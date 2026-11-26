function validateId(paramName) {
  return (req, res, next, value) => {
    const id = String(value);
    if (!/^[1-9]\d{0,18}$/.test(id) ||
        (id.length === 19 && id > "9223372036854775807")) {
      return res.status(400).json({ error: `Invalid ${paramName}.` });
    }
    next();
  };
}

module.exports = validateId;
