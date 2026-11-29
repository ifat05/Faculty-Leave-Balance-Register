const leaveApplicationService = require('../services/leaveApplication.service');

/**
 * Submit a new leave application (Faculty).
 * POST /api/leave-applications
 */
const createApplicationHandler = async (req, res, next) => {
  try {
    const {
      category,
      startDate,
      endDate,
      days,
      reason,
      classesToAdjust,
      workAdjustments,
    } = req.body;

    const application = await leaveApplicationService.createApplication({
      applicantId: req.user._id,
      category,
      startDate,
      endDate,
      days,
      reason,
      classesToAdjust,
      workAdjustments,
    });

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      application,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get applications submitted by the authenticated faculty member.
 * GET /api/leave-applications/my
 */
const getMyApplicationsHandler = async (req, res, next) => {
  try {
    const { status, year, page, limit } = req.query;
    const result = await leaveApplicationService.getMyApplications(req.user._id, {
      status,
      year,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get workload adjustments for the authenticated faculty member.
 * GET /api/leave-applications/adjustments
 */
const getMyAdjustmentsHandler = async (req, res, next) => {
  try {
    const { year } = req.query;
    const adjustments = await leaveApplicationService.getMyAdjustments(req.user._id, { year });

    res.status(200).json({
      success: true,
      adjustments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get pending applications for HOD of applicant's department.
 * GET /api/leave-applications/pending-hod
 */
const getPendingHodApplicationsHandler = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await leaveApplicationService.getPendingHodApplications(
      req.user.department,
      { page, limit }
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get department applications history for HOD.
 * GET /api/leave-applications/department
 */
const getDepartmentApplicationsHandler = async (req, res, next) => {
  try {
    const { status, year, page, limit } = req.query;
    const result = await leaveApplicationService.getDepartmentApplications(
      req.user.department,
      { status, year, page, limit }
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Review leave application by HOD (APPROVED / REJECTED).
 * POST /api/leave-applications/:id/hod-review
 */
const hodReviewApplicationHandler = async (req, res, next) => {
  try {
    let { decision, action, remarks } = req.body;
    if (!decision && action) {
      if (['RECOMMEND', 'RECOMMENDED', 'APPROVE', 'APPROVED'].includes(action)) decision = 'APPROVED';
      else if (['REJECT', 'REJECTED'].includes(action)) decision = 'REJECTED';
    }
    const application = await leaveApplicationService.hodReviewApplication(
      req.params.id,
      { decision, remarks, hodUser: req.user }
    );

    res.status(200).json({
      success: true,
      message: `Application ${decision === 'REJECTED' ? 'rejected by HOD' : 'approved by HOD and forwarded to Principal'}`,
      application,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get pending applications for Principal.
 * GET /api/leave-applications/pending-principal
 */
const getPendingPrincipalApplicationsHandler = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await leaveApplicationService.getPendingPrincipalApplications({
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all college-wide applications with filters (Principal).
 * GET /api/leave-applications/all
 */
const getAllApplicationsHandler = async (req, res, next) => {
  try {
    const { department, status, year, staffId, page, limit } = req.query;
    const result = await leaveApplicationService.getAllApplications({
      department,
      status,
      year,
      staffId,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Review leave application by Principal (APPROVED / REJECTED).
 * POST /api/leave-applications/:id/principal-review
 */
const principalReviewApplicationHandler = async (req, res, next) => {
  try {
    let { decision, action, remarks } = req.body;
    if (!decision && action) {
      if (['APPROVE', 'APPROVED'].includes(action)) decision = 'APPROVED';
      else if (['REJECT', 'REJECTED'].includes(action)) decision = 'REJECTED';
    }
    const application = await leaveApplicationService.principalReviewApplication(
      req.params.id,
      { decision, remarks, principalUser: req.user }
    );

    res.status(200).json({
      success: true,
      message: `Application ${decision === 'APPROVED' ? 'approved and balance updated' : 'rejected by Principal'}`,
      application,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single application by ID (Role-scoped).
 * GET /api/leave-applications/:id
 */
const getApplicationByIdHandler = async (req, res, next) => {
  try {
    const application = await leaveApplicationService.getApplicationById(
      req.params.id,
      req.user
    );

    res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createApplicationHandler,
  getMyApplicationsHandler,
  getMyAdjustmentsHandler,
  getPendingHodApplicationsHandler,
  getDepartmentApplicationsHandler,
  hodReviewApplicationHandler,
  getPendingPrincipalApplicationsHandler,
  getAllApplicationsHandler,
  principalReviewApplicationHandler,
  getApplicationByIdHandler,
};
