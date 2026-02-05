const Leave = require('../models/Leave');
const Teacher = require('../models/Teacher');

// Apply for leave
exports.applyLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, totalDays, reason } = req.body;
    const teacherId = req.user.id; // From auth middleware

    // Check if teacher exists
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    // REMOVED LEAVE BALANCE CHECK - No longer checking balance
    // Leave applications are now only limited by leave type rules in frontend

    // Create leave application
    const leave = new Leave({
      teacher: teacherId,
      leaveType,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      totalDays,
      reason,
      status: 'Pending', // Added status
      appliedDate: new Date() // Added applied date
    });

    await leave.save();

    res.status(201).json({
      message: 'Leave application submitted successfully',
      leave: {
        id: leave._id,
        teacher: leave.teacher,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        totalDays: leave.totalDays,
        reason: leave.reason,
        status: leave.status,
        appliedDate: leave.appliedDate
      }
    });
  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({ error: 'Failed to submit leave application', details: error.message });
  }
};

// Get all leaves for a teacher
exports.getMyLeaves = async (req, res) => {
  try {
    const teacherId = req.user.id;
    
    const leaves = await Leave.find({ teacher: teacherId })
      .sort({ appliedDate: -1 })
      .populate('teacher', 'name email department');

    res.json({
      message: 'Leaves retrieved successfully',
      leaves
    });
  } catch (error) {
    console.error('Get leaves error:', error);
    res.status(500).json({ error: 'Failed to retrieve leaves' });
  }
};