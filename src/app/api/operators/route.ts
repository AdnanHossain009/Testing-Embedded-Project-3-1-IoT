import connectMongoDB from '@/lib/mongodb';
import { User } from '@/models/User';
import { NextRequest, NextResponse } from 'next/server';

// GET - List all operators (Master Admin only)
export async function GET(request: NextRequest) {
  try {
    await connectMongoDB();
    
    // In a real app, you'd verify the user's session/token here
    // For now, we'll assume the request is authenticated
    
    const operators = await User.find({ role: 'operator' })
      .select('-password')
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      operators
    });

  } catch (error) {
    console.error('Get operators error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create new operator (Master Admin only)
export async function POST(request: NextRequest) {
  try {
    await connectMongoDB();
    const { username, password, createdBy } = await request.json();

    // Validation
    if (!username || !password || !createdBy) {
      return NextResponse.json(
        { success: false, message: 'Username, password, and createdBy are required' },
        { status: 400 }
      );
    }

    if (username.length < 3 || username.length > 50) {
      return NextResponse.json(
        { success: false, message: 'Username must be between 3 and 50 characters' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Check if username already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'Username already exists' },
        { status: 409 }
      );
    }

    // Verify that createdBy is a master-admin
    const creatorUser = await User.findOne({ username: createdBy });
    if (!creatorUser || creatorUser.role !== 'master-admin') {
      return NextResponse.json(
        { success: false, message: 'Only Master Admin can create operators' },
        { status: 403 }
      );
    }

    // Create new operator
    const newOperator = new User({
      username,
      password,
      role: 'operator',
      createdBy,
      isActive: true
    });

    await newOperator.save();

    return NextResponse.json({
      success: true,
      message: 'Operator created successfully',
      operator: {
        id: newOperator._id,
        username: newOperator.username,
        role: newOperator.role,
        createdBy: newOperator.createdBy,
        isActive: newOperator.isActive,
        createdAt: newOperator.createdAt
      }
    });

  } catch (error) {
    console.error('Create operator error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}