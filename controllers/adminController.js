const Leave = require('../models/Leave');
const Teacher = require('../models/Teacher');

// Get all pending leaves (for admin)
exports.getAllPendingLeaves = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const pendingLeaves = await Leave.find({ status: 'Pending' })
      .populate('teacher', 'name email department')
      .sort({ appliedDate: -1 });

    res.json({
      message: 'Pending leaves retrieved successfully',
      leaves: pendingLeaves
    });
  } catch (error) {
    console.error('Get pending leaves error:', error);
    res.status(500).json({ error: 'Failed to retrieve pending leaves' });
  }
};

// Get all leaves (for admin)
exports.getAllLeaves = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const leaves = await Leave.find({})
      .populate('teacher', 'name email department')
      .sort({ appliedDate: -1 });

    res.json({
      message: 'All leaves retrieved successfully',
      leaves: leaves
    });
  } catch (error) {
    console.error('Get all leaves error:', error);
    res.status(500).json({ error: 'Failed to retrieve leaves' });
  }
};

// Approve or reject leave
exports.updateLeaveStatus = async (req, res) => {
  try {
    console.log('=== UPDATE LEAVE STATUS START ===');
    
    // Check if user is admin
    if (req.user.role !== 'admin') {
      console.log('Access denied - User is not admin');
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const { leaveId } = req.params;
    const { status, reviewNotes } = req.body;

    console.log('Leave ID:', leaveId);
    console.log('Status:', status);
    console.log('Review Notes:', reviewNotes);

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be "Approved" or "Rejected"' });
    }

    const leave = await Leave.findById(leaveId);
    if (!leave) {
      console.log('Leave not found with ID:', leaveId);
      return res.status(404).json({ error: 'Leave application not found' });
    }

    console.log('Current leave status:', leave.status);
    console.log('Teacher ID:', leave.teacher);

    // Update leave status
    leave.status = status;
    leave.reviewNotes = reviewNotes || ''; // Default to empty string
    leave.reviewedBy = req.user.id;
    leave.reviewedDate = new Date();

    // NO LONGER DEDUCTING FROM LEAVE BALANCE
    // Leave approval no longer affects teacher's leave balance
    
    await leave.save();
    console.log('Leave saved successfully');

    // Get updated leave with teacher info
    const updatedLeave = await Leave.findById(leaveId)
      .populate('teacher', 'name email department')
      .populate('reviewedBy', 'name email');

    console.log('=== UPDATE LEAVE STATUS SUCCESS ===');
    
    const responseData = {
      message: `Leave application ${status.toLowerCase()} successfully`,
      leave: updatedLeave
    };
    
    console.log('Sending response:', responseData);
    res.json(responseData);
    
  } catch (error) {
    console.error('=== UPDATE LEAVE STATUS ERROR ===');
    console.error('Error:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({ 
      error: 'Failed to update leave status',
      details: error.message 
    });
  }
};