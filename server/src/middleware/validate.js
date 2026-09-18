import { HttpError } from '../utils/httpError.js';

// validate({ body?, query?, params? }) — zod schemas; parsed values replace the originals.
export const validate = (schemas) => (req, res, next) => {
  const errors = [];
  for (const key of ['body', 'query', 'params']) {
    const schema = schemas[key];
    if (!schema) continue;
    const result = schema.safeParse(req[key] ?? {});
    if (result.success) {
      // Express 5 exposes req.query as a getter; assign the parsed copy where possible.
      if (key === 'query') req.validatedQuery = result.data;
      else req[key] = result.data;
    } else {
      errors.push(...result.error.issues.map((i) => ({
        path: [key, ...i.path].join('.'),
        message: i.message === 'Required' ? `${i.path.join('.') || key} is required` : i.message,
      })));
    }
  }
  if (errors.length) return next(new HttpError(400, errors[0].message, errors));
  return next();
};
