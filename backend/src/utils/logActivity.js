const ActivityLog = require("../models/ActivityLog");
const logger = require("./logger");

/**
 * Fire-and-forget activity log write. We don't want a logging failure
 * to ever break the primary request, so errors are swallowed (and logged).
 */
const logActivity = async ({ req, userId, action, module, targetId = null, oldValue = null, newValue = null }) => {
  try {
    await ActivityLog.create({
      user: userId,
      action,
      module,
      targetId,
      oldValue,
      newValue,
      ip: req?.ip,
      userAgent: req?.headers?.["user-agent"],
    });
  } catch (err) {
    logger.error(`Activity log failed [${module}/${action}]: ${err.message}`);
  }
};

module.exports = logActivity;
