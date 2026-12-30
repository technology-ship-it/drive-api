// GET /api/test
export const getTest = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Frontend and Backend Connected Successfully',
  });
};
