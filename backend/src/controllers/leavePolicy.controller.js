const { LeavePolicy, DEFAULT_LEAVE_CATEGORIES } = require('../models/LeavePolicy');
const { isValidDate } = require('../services/leaveBalance.service');

/**
 * @desc    Get active institutional leave policy & categories
 * @route   GET /api/leave-policy
 * @access  Private (All authenticated roles)
 */
const getPolicy = async (req, res) => {
  try {
    const year = req.query.year ? parseInt(req.query.year, 10) : new Date().getFullYear();

    const policy = await LeavePolicy.findOne({ year }).populate('updatedBy', 'name employeeId email');

    // Never auto-create policy with 13! Return configured: false if not configured by Principal
    if (!policy) {
      return res.status(200).json({
        success: true,
        configured: false,
        policy: null,
        categories: DEFAULT_LEAVE_CATEGORIES,
        message: `Annual leave policy for calendar year ${year} has not yet been configured by the Principal.`,
      });
    }

    return res.status(200).json({
      success: true,
      configured: true,
      policy,
      categories: policy.categories,
      sharedBalanceCategories: policy.categories.filter((c) => c.drawsFromSharedBalance),
      unpaidCategories: policy.categories.filter((c) => !c.drawsFromSharedBalance),
    });
  } catch (error) {
    console.error('Error fetching leave policy:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve leave policy.' });
  }
};

/**
 * @desc    Update annual leave entitlement & policy settings (Principal only)
 * @route   PUT /api/leave-policy
 * @access  Private (Principal only)
 */
const updatePolicy = async (req, res) => {
  try {
    const { year, annualEntitlement, policyEstablishedAt, policyNotes } = req.body;

    const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
    const entitlement = parseInt(annualEntitlement, 10);

    if (isNaN(entitlement) || entitlement < 1) {
      return res.status(400).json({
        success: false,
        message: 'Annual paid leave entitlement must be a positive integer (minimum 1 day).',
      });
    }

    let policy = await LeavePolicy.findOne({ year: targetYear });

    if (!policy) {
      // Initial Policy Creation: policyEstablishedAt is strictly required!
      if (!policyEstablishedAt || !isValidDate(policyEstablishedAt)) {
        return res.status(400).json({
          success: false,
          message: 'A valid policy establishment cutoff date (policyEstablishedAt) is required for initial policy configuration.',
        });
      }

      policy = new LeavePolicy({
        year: targetYear,
        baseAnnualEntitlement: entitlement,
        currentAnnualEntitlement: entitlement,
        policyEstablishedAt: new Date(policyEstablishedAt),
        calendarYearStart: new Date(Date.UTC(targetYear, 0, 1)),
        calendarYearEnd: new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59)),
        carryForwardAllowed: false,
        categories: DEFAULT_LEAVE_CATEGORIES,
        policyNotes: policyNotes ? policyNotes.trim() : 'Common annual paid leave balance shared across all 5 paid categories. Loss of Pay (LOP) tracked separately.',
        updatedBy: req.user._id,
      });
    } else {
      // Updating Existing Policy
      // If legacy policy was missing policyEstablishedAt, Principal can explicitly configure it
      if (!policy.policyEstablishedAt && policyEstablishedAt) {
        if (!isValidDate(policyEstablishedAt)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid policy establishment cutoff date provided.',
          });
        }
        policy.policyEstablishedAt = new Date(policyEstablishedAt);
      }

      // If legacy policy was missing baseAnnualEntitlement, set it from initial configuration
      if (!policy.baseAnnualEntitlement) {
        policy.baseAnnualEntitlement = entitlement;
      }

      // Record revision in revisions log
      const priorEntitlement = policy.currentAnnualEntitlement ?? policy.baseAnnualEntitlement;
      if (!policy.revisions) policy.revisions = [];
      policy.revisions.push({
        annualEntitlement: priorEntitlement,
        previousEntitlement: priorEntitlement,
        newEntitlement: entitlement,
        revisedAt: new Date(),
        revisedBy: req.user._id,
        reason: policyNotes ? policyNotes.trim() : 'Mid-year annual entitlement revision',
      });

      // Update current annual entitlement (Option B: baseAnnualEntitlement for existing faculty is preserved)
      policy.currentAnnualEntitlement = entitlement;
      if (policyNotes) policy.policyNotes = policyNotes.trim();
      policy.updatedBy = req.user._id;
    }

    await policy.save();

    return res.status(200).json({
      success: true,
      message: `Annual leave policy for year ${targetYear} saved successfully. Current entitlement is ${entitlement} days.`,
      policy,
    });
  } catch (error) {
    console.error('Error updating leave policy:', error);
    return res.status(500).json({ success: false, message: 'Failed to update leave policy.' });
  }
};

module.exports = {
  getPolicy,
  updatePolicy,
};
