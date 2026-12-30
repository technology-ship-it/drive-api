import ApiError from '../utils/ApiError.js';
import { getDriveClient, getSessionUser, getDriveUser } from '../services/driveService.js';
import { getDriveReport } from '../services/reportService.js';
import { getList, computeStats } from '../services/analysisStore.js';

// GET /api/reports/drive[?fresh=1]
export const getDriveReportHandler = async (req, res) => {
  if (!req.session.googleTokens) {
    return res.json({ success: true, connected: false, report: null });
  }

  try {
    const user = await getSessionUser(req);
    const { drive } = getDriveClient(req);
    const { storageQuota } = await getDriveUser(drive);
    const report = await getDriveReport(drive, user.emailAddress, {
      fresh: req.query.fresh === '1',
      storageQuota,
    });
    const analysis = computeStats(await getList(user.emailAddress));
    return res.json({
      success: true, connected: true, account: user, report: { ...report, analysis },
    });
  } catch (err) {
    console.error('Drive report error:', err.message);
    throw new ApiError(502, 'Unable to build the Google Drive report right now');
  }
};
