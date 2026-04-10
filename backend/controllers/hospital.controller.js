const Hospital = require('../models/Hospital');

// GET /api/hospitals — List with search & pagination
const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, city, name, type, tier, active } = req.query;
    const filter = {};

    if (city) filter.city = new RegExp(city, 'i');
    if (name) filter.name = new RegExp(name, 'i');
    if (type) filter.type = type;
    if (tier) filter.tier = tier;
    if (active !== undefined) filter.isActive = active === 'true';

    // If user is insurer_admin, only show hospitals empanelled with their insurer
    if (req.user.role === 'insurer_admin' && req.user.insurerId) {
      filter.empanelledInsurers = req.user.insurerId;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [hospitals, total] = await Promise.all([
      Hospital.find(filter)
        .sort({ name: 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Hospital.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: hospitals,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/hospitals/search?q= — Text search
const search = async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search query must be at least 2 characters',
      });
    }

    const filter = {
      $or: [
        { name: new RegExp(q, 'i') },
        { city: new RegExp(q, 'i') },
        { rohiniId: new RegExp(q, 'i') },
      ],
      isActive: true,
    };

    // Scope for insurer admins
    if (req.user.role === 'insurer_admin' && req.user.insurerId) {
      filter.empanelledInsurers = req.user.insurerId;
    }

    const hospitals = await Hospital.find(filter)
      .sort({ name: 1 })
      .limit(parseInt(limit))
      .lean();

    res.json({ success: true, data: hospitals });
  } catch (error) {
    next(error);
  }
};

// GET /api/hospitals/:id — Get by ID
const getById = async (req, res, next) => {
  try {
    const hospital = await Hospital.findById(req.params.id)
      .populate('empanelledInsurers', 'name irdaiRegistration status')
      .lean();

    if (!hospital) {
      return res.status(404).json({ success: false, error: 'Hospital not found' });
    }

    // Insurer admins can only view empanelled hospitals
    if (req.user.role === 'insurer_admin' && req.user.insurerId) {
      const isEmpanelled = hospital.empanelledInsurers.some(
        (ins) => ins._id.toString() === req.user.insurerId.toString()
      );
      if (!isEmpanelled) {
        return res.status(403).json({ success: false, error: 'Hospital not in your network' });
      }
    }

    res.json({ success: true, data: hospital });
  } catch (error) {
    next(error);
  }
};

// POST /api/hospitals — Create (manager only)
const create = async (req, res, next) => {
  try {
    const {
      name,
      rohiniId,
      address,
      city,
      state,
      pincode,
      type,
      tier,
      specialities,
      bedCount,
      avgBillingPerDay,
      empanelledInsurers,
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Hospital name is required' });
    }

    // Check for duplicate rohiniId
    if (rohiniId) {
      const existing = await Hospital.findOne({ rohiniId });
      if (existing) {
        return res.status(409).json({ success: false, error: 'Rohini ID already exists' });
      }
    }

    const hospital = await Hospital.create({
      name,
      rohiniId,
      address,
      city,
      state,
      pincode,
      type,
      tier,
      specialities,
      bedCount,
      avgBillingPerDay,
      empanelledInsurers: empanelledInsurers || [],
    });

    res.status(201).json({ success: true, data: hospital });
  } catch (error) {
    next(error);
  }
};

// PUT /api/hospitals/:id — Update (manager only)
const update = async (req, res, next) => {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) {
      return res.status(404).json({ success: false, error: 'Hospital not found' });
    }

    const allowedFields = [
      'name',
      'rohiniId',
      'address',
      'city',
      'state',
      'pincode',
      'type',
      'tier',
      'specialities',
      'bedCount',
      'avgBillingPerDay',
      'isActive',
      'empanelledInsurers',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        hospital[field] = req.body[field];
      }
    });

    await hospital.save();

    res.json({ success: true, data: hospital });
  } catch (error) {
    next(error);
  }
};

module.exports = { list, search, getById, create, update };
