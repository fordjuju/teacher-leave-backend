const Leave = require('../models/Leave');
const Teacher = require('../models/Teacher');

// Generate summary report
exports.generateSummaryReport = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const { startDate, endDate, department } = req.query;
    
    // Build filter
    const filter = {};
    
    if (startDate && endDate) {
      filter.appliedDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    if (department && department !== 'all') {
      // Find teachers in department
      const teachersInDept = await Teacher.find({ department });
      const teacherIds = teachersInDept.map(t => t._id);
      filter.teacher = { $in: teacherIds };
    }

    // Get leaves with filters
    const leaves = await Leave.find(filter)
      .populate('teacher', 'name email department')
      .sort({ appliedDate: -1 });

    // Calculate statistics
    const totalLeaves = leaves.length;
    const approvedLeaves = leaves.filter(l => l.status === 'Approved').length;
    const pendingLeaves = leaves.filter(l => l.status === 'Pending').length;
    const rejectedLeaves = leaves.filter(l => l.status === 'Rejected').length;
    
    const totalDays = leaves
      .filter(l => l.status === 'Approved')
      .reduce((sum, leave) => sum + leave.totalDays, 0);

    // Department-wise statistics
    const departmentStats = {};
    leaves.forEach(leave => {
      const dept = leave.teacher?.department || 'Unknown';
      if (!departmentStats[dept]) {
        departmentStats[dept] = {
          total: 0,
          approved: 0,
          pending: 0,
          rejected: 0,
          days: 0
        };
      }
      departmentStats[dept].total++;
      departmentStats[dept][leave.status.toLowerCase()]++;
      if (leave.status === 'Approved') {
        departmentStats[dept].days += leave.totalDays;
      }
    });

    // Monthly trend
    const monthlyTrend = {};
    leaves.forEach(leave => {
      const monthYear = new Date(leave.appliedDate).toLocaleDateString('en-US', { 
        month: 'short', 
        year: 'numeric' 
      });
      if (!monthlyTrend[monthYear]) {
        monthlyTrend[monthYear] = 0;
      }
      monthlyTrend[monthYear]++;
    });

    // Leave type distribution
    const leaveTypeStats = {};
    leaves.forEach(leave => {
      const type = leave.leaveType;
      if (!leaveTypeStats[type]) {
        leaveTypeStats[type] = 0;
      }
      leaveTypeStats[type]++;
    });

    // Top teachers with most leaves
    const teacherStats = {};
    leaves.forEach(leave => {
      const teacherName = leave.teacher?.name || 'Unknown';
      if (!teacherStats[teacherName]) {
        teacherStats[teacherName] = {
          department: leave.teacher?.department || 'Unknown',
          totalLeaves: 0,
          approvedLeaves: 0,
          totalDays: 0
        };
      }
      teacherStats[teacherName].totalLeaves++;
      if (leave.status === 'Approved') {
        teacherStats[teacherName].approvedLeaves++;
        teacherStats[teacherName].totalDays += leave.totalDays;
      }
    });

    // Convert to arrays and sort
    const departmentStatsArray = Object.entries(departmentStats)
      .map(([department, stats]) => ({ department, ...stats }))
      .sort((a, b) => b.total - a.total);

    const monthlyTrendArray = Object.entries(monthlyTrend)
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => new Date(a.month) - new Date(b.month));

    const leaveTypeStatsArray = Object.entries(leaveTypeStats)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    const teacherStatsArray = Object.entries(teacherStats)
      .map(([teacher, stats]) => ({ teacher, ...stats }))
      .sort((a, b) => b.totalDays - a.totalDays)
      .slice(0, 10); // Top 10 teachers

    res.json({
      message: 'Report generated successfully',
      report: {
        summary: {
          totalLeaves,
          approvedLeaves,
          pendingLeaves,
          rejectedLeaves,
          totalDays,
          approvalRate: totalLeaves > 0 ? ((approvedLeaves / totalLeaves) * 100).toFixed(1) : 0
        },
        timePeriod: {
          startDate: startDate || 'Beginning',
          endDate: endDate || 'Present',
          department: department || 'All Departments'
        },
        departmentStats: departmentStatsArray,
        monthlyTrend: monthlyTrendArray,
        leaveTypeStats: leaveTypeStatsArray,
        topTeachers: teacherStatsArray,
        rawData: leaves.slice(0, 100) // Limit raw data for performance
      }
    });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
};

// Export report as CSV
exports.exportReportCSV = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    const { startDate, endDate, department } = req.query;
    
    // Build filter
    const filter = {};
    
    if (startDate && endDate) {
      filter.appliedDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    if (department && department !== 'all') {
      const teachersInDept = await Teacher.find({ department });
      const teacherIds = teachersInDept.map(t => t._id);
      filter.teacher = { $in: teacherIds };
    }

    // Get leaves with filters
    const leaves = await Leave.find(filter)
      .populate('teacher', 'name email department')
      .sort({ appliedDate: -1 });

    // Create CSV content
    let csvContent = 'Leave ID,Teacher Name,Teacher Email,Department,Leave Type,Start Date,End Date,Total Days,Reason,Status,Applied Date,Reviewed By,Review Notes\n';
    
    leaves.forEach(leave => {
      const row = [
        leave._id,
        `"${leave.teacher?.name || 'N/A'}"`,
        leave.teacher?.email || 'N/A',
        leave.teacher?.department || 'N/A',
        leave.leaveType,
        new Date(leave.startDate).toLocaleDateString(),
        new Date(leave.endDate).toLocaleDateString(),
        leave.totalDays,
        `"${leave.reason.replace(/"/g, '""')}"`, // Escape quotes for CSV
        leave.status,
        new Date(leave.appliedDate).toLocaleDateString(),
        leave.reviewedBy || 'N/A',
        `"${(leave.reviewNotes || '').replace(/"/g, '""')}"`
      ];
      csvContent += row.join(',') + '\n';
    });

    // Set headers for file download
    const filename = `leave_report_${new Date().toISOString().split('T')[0]}.csv`;
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ error: 'Failed to export report' });
  }
};
