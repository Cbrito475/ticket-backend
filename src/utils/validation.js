const z = require('zod');

const validate = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map(issue => issue.message);
      return res.status(400).json({ error: errors[0] });
    }
    req.body = result.data;
    next();
  };
};

module.exports = { validate };