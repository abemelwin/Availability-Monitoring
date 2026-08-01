/**
 * Role-Based Access Control (RBAC) middleware
 *
 * Roles hierarchy:
 *   admin          - full system access, all branches
 *   branch_manager - manage technicians within their assigned branch
 *   technician     - manage own status and location only
 */

const ROLES = {
  ADMIN: 'admin',
  BRANCH_MANAGER: 'branch_manager',
  TECHNICIAN: 'technician',
};

/**
 * Check if user is an admin
 */
const isAdmin = (req, res, next) => {
  if (req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({
      error: 'Admin access required.',
    });
  }
  next();
};

/**
 * Check if user is admin or branch manager
 */
const isManagerOrAdmin = (req, res, next) => {
  if (req.user.role !== ROLES.ADMIN && req.user.role !== ROLES.BRANCH_MANAGER) {
    return res.status(403).json({
      error: 'Manager or admin access required.',
    });
  }
  next();
};

/**
 * Branch-scoped access: ensures branch_managers can only access
 * resources within their own branch. Admins bypass this check.
 *
 * Expects branchId in req.params.branchId or req.body.branch
 */
const branchAccess = (req, res, next) => {
  // Admins have access to all branches
  if (req.user.role === ROLES.ADMIN) {
    return next();
  }

  // Branch managers can only access their own branch
  if (req.user.role === ROLES.BRANCH_MANAGER) {
    const targetBranch =
      req.params.branchId || req.body.branch || req.query.branch;

    if (!targetBranch) {
      return next(); // No branch specified, let the route handler deal with it
    }

    const userBranch = req.user.branch?.toString() || req.user.branch;

    if (userBranch !== targetBranch.toString()) {
      return res.status(403).json({
        error: 'You can only access resources within your assigned branch.',
      });
    }
  }

  next();
};

/**
 * Ensure technician can only modify their own resources.
 * Admins and branch_managers bypass this check.
 *
 * Expects userId in req.params.userId or req.params.technicianId
 */
const selfOrManager = (req, res, next) => {
  if (req.user.role === ROLES.ADMIN || req.user.role === ROLES.BRANCH_MANAGER) {
    return next();
  }

  const targetUserId = req.params.userId || req.params.technicianId;

  if (targetUserId && targetUserId !== req.user._id.toString()) {
    return res.status(403).json({
      error: 'You can only access your own resources.',
    });
  }

  next();
};

module.exports = {
  ROLES,
  isAdmin,
  isManagerOrAdmin,
  branchAccess,
  selfOrManager,
};
