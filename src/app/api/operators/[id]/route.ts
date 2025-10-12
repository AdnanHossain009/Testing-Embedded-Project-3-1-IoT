import connectMongoDB from '@/lib/mongodb';
import { User } from '@/models/User';
import { NextRequest, NextResponse } from 'next/server';

// DELETE - Delete operator by ID (Master Admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectMongoDB();
    const { id } = params;
    const { deletedBy } = await request.json();

    if (!deletedBy) {
      return NextResponse.json(
        { success: false, message: 'deletedBy is required' },
        { status: 400 }
      );
    }

    // Verify that deletedBy is a master-admin
    const deleterUser = await User.findOne({ username: deletedBy });
    if (!deleterUser || deleterUser.role !== 'master-admin') {
      return NextResponse.json(
        { success: false, message: 'Only Master Admin can delete operators' },
        { status: 403 }
      );
    }

    // Find and delete the operator
    const operator = await User.findById(id);
    if (!operator) {
      return NextResponse.json(
        { success: false, message: 'Operator not found' },
        { status: 404 }
      );
    }

    if (operator.role !== 'operator') {
      return NextResponse.json(
        { success: false, message: 'Can only delete operators' },
        { status: 400 }
      );
    }

    await User.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Operator deleted successfully'
    });

  } catch (error) {
    console.error('Delete operator error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}