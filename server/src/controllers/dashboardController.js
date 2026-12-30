// GET /api/dashboard/summary[?fresh=1]
// Real counts come from the connected Google Drive and the analysis list.
// Sales data is still a placeholder until files are analysed (Phase 9).
import { getDriveClient, getSessionUser, countFolders } from '../services/driveService.js';
import { getList, computeStats } from '../services/analysisStore.js';

const EMPTY_STATS = computeStats([]);

export const getDashboardSummary = async (req, res) => {
  const connected = Boolean(req.session?.googleTokens);
  let analysis = EMPTY_STATS;
  let folders = null;
  let countError = null;

  if (connected) {
    try {
      const user = await getSessionUser(req);
      analysis = computeStats(await getList(user.emailAddress));
      const { drive } = getDriveClient(req);
      folders = await countFolders(drive, user.emailAddress, { fresh: req.query.fresh === '1' });
    } catch (err) {
      console.error('Dashboard counts error:', err.message);
      countError = 'Could not count Google Drive folders right now.';
    }
  }

  res.status(200).json({
    success: true,
    data: {
      totalFilesAnalysed: analysis.analysed,
      totalFoldersConnected: folders?.total ?? 0,
      folders, // { total, hidden, capped, countedAt } or null
      analysis, // counts for the analysis list
      countError,
      googleDriveConnected: connected,
      salesOverview: [
        { month: 'Jul', sales: 0 },
        { month: 'Aug', sales: 0 },
        { month: 'Sep', sales: 0 },
        { month: 'Oct', sales: 0 },
        { month: 'Nov', sales: 0 },
        { month: 'Dec', sales: 0 },
      ],
      recentActivity: [
        {
          id: 1,
          type: 'system',
          message: 'Backend server started',
          time: new Date(Date.now() - process.uptime() * 1000).toISOString(),
        },
        {
          id: 2,
          type: 'system',
          message: 'Frontend connected to backend',
          time: new Date().toISOString(),
        },
      ],
    },
  });
};
