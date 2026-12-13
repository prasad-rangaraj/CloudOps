export const sendSuccess = (res, { statusCode = 200, message = 'Success', data = null, meta = null }) => {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
};

export const sendError = (res, { statusCode = 500, message = 'Internal server error', errorCode = 'INTERNAL_ERROR', details = null }) => {
  const payload = {
    success: false,
    message,
    errorCode,
  };
  if (details) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
};

export const sendCsv = (res, { filename, csv }) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
};
