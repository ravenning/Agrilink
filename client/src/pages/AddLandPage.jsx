import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { landsAPI } from '../services/api';

const soilTypes = ['Loamy', 'Sandy Loam', 'Clay', 'Alluvial', 'Red Earth', 'Sandy', 'Silty', 'Peaty'];
const terrainTypes = ['Flat', 'Gently Sloping', 'Hilly', 'Valley', 'Highland', 'Wetland'];

export default function AddLandPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: {
      coordinates: [0, 0], // [longitude, latitude]
      address: '',
      state: '',
      lga: '',
      village: ''
    },
    sizeHectares: '',
    soilType: '',
    terrain: 'Flat',
    waterAccess: {
      hasIrrigation: false,
      hasRiver: false,
      hasBorehole: false,
      hasRainwater: true
    },
    pricePerYear: '',
    currency: 'NGN',
    isNegotiable: false,
    features: []
  });

  const [newFeature, setNewFeature] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      if (type === 'checkbox') {
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: checked
          }
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value
          }
        }));
      }
    } else if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        [name]: checked
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleCoordinatesChange = (index, value) => {
    const newCoords = [...formData.location.coordinates];
    newCoords[index] = parseFloat(value) || 0;
    setFormData(prev => ({
      ...prev,
      location: {
        ...prev.location,
        coordinates: newCoords
      }
    }));
  };

  const addFeature = () => {
    if (newFeature.trim() && !formData.features.includes(newFeature.trim())) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, newFeature.trim()]
      }));
      setNewFeature('');
    }
  };

  const removeFeature = (featureToRemove) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter(f => f !== featureToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate coordinates
      if (formData.location.coordinates[0] === 0 && formData.location.coordinates[1] === 0) {
        toast.error('Please provide valid GPS coordinates');
        return;
      }

      await landsAPI.create(formData);
      toast.success('Land listed successfully!');
      navigate('/lands');
    } catch (error) {
      console.error('Error creating land:', error);
      toast.error(error.response?.data?.message || 'Failed to create land listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>List New Land 🌾</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            Add your newly acquired land to the marketplace
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card__header">
          <span className="card__title">Land Information</span>
        </div>

        <div className="form-group">
          <label className="form-label">Land Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g., Fertile Farmland at Ota"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description *</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            className="form-input"
            rows={4}
            placeholder="Describe the land, its suitability for farming, accessibility, etc."
            required
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Size (Hectares) *</label>
            <input
              type="number"
              name="sizeHectares"
              value={formData.sizeHectares}
              onChange={handleChange}
              className="form-input"
              step="0.1"
              min="0.1"
              placeholder="e.g., 2.5"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Soil Type *</label>
            <select
              name="soilType"
              value={formData.soilType}
              onChange={handleChange}
              className="form-input"
              required
            >
              <option value="">Select soil type</option>
              {soilTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Terrain</label>
          <select
            name="terrain"
            value={formData.terrain}
            onChange={handleChange}
            className="form-input"
          >
            {terrainTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="card__header" style={{ marginTop: '2rem' }}>
          <span className="card__title">Location Details</span>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Longitude *</label>
            <input
              type="number"
              step="any"
              value={formData.location.coordinates[0]}
              onChange={(e) => handleCoordinatesChange(0, e.target.value)}
              className="form-input"
              placeholder="e.g., 3.3792"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Latitude *</label>
            <input
              type="number"
              step="any"
              value={formData.location.coordinates[1]}
              onChange={(e) => handleCoordinatesChange(1, e.target.value)}
              className="form-input"
              placeholder="e.g., 6.5244"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Address</label>
          <input
            type="text"
            name="location.address"
            value={formData.location.address}
            onChange={handleChange}
            className="form-input"
            placeholder="Street address or landmark"
          />
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">State</label>
            <input
              type="text"
              name="location.state"
              value={formData.location.state}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g., Lagos"
            />
          </div>

          <div className="form-group">
            <label className="form-label">LGA</label>
            <input
              type="text"
              name="location.lga"
              value={formData.location.lga}
              onChange={handleChange}
              className="form-input"
              placeholder="Local Government Area"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Village/Town</label>
            <input
              type="text"
              name="location.village"
              value={formData.location.village}
              onChange={handleChange}
              className="form-input"
              placeholder="Village or town name"
            />
          </div>
        </div>

        <div className="card__header" style={{ marginTop: '2rem' }}>
          <span className="card__title">Water Access</span>
        </div>

        <div className="checkbox-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="waterAccess.hasIrrigation"
              checked={formData.waterAccess.hasIrrigation}
              onChange={handleChange}
            />
            Irrigation System
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="waterAccess.hasRiver"
              checked={formData.waterAccess.hasRiver}
              onChange={handleChange}
            />
            Nearby River/Stream
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="waterAccess.hasBorehole"
              checked={formData.waterAccess.hasBorehole}
              onChange={handleChange}
            />
            Borehole/Well
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="waterAccess.hasRainwater"
              checked={formData.waterAccess.hasRainwater}
              onChange={handleChange}
            />
            Rainwater Dependent
          </label>
        </div>

        <div className="card__header" style={{ marginTop: '2rem' }}>
          <span className="card__title">Pricing</span>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Annual Price (NGN) *</label>
            <input
              type="number"
              name="pricePerYear"
              value={formData.pricePerYear}
              onChange={handleChange}
              className="form-input"
              min="0"
              placeholder="e.g., 50000"
              required
            />
          </div>

          <div className="form-group">
            <label className="checkbox-label" style={{ marginTop: '2rem' }}>
              <input
                type="checkbox"
                name="isNegotiable"
                checked={formData.isNegotiable}
                onChange={handleChange}
              />
              Price is negotiable
            </label>
          </div>
        </div>

        <div className="card__header" style={{ marginTop: '2rem' }}>
          <span className="card__title">Features & Amenities</span>
        </div>

        <div className="form-group">
          <label className="form-label">Add Features</label>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
            <input
              type="text"
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              className="form-input"
              placeholder="e.g., Fenced, Good road access, Storage facility"
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
            />
            <button type="button" onClick={addFeature} className="btn btn--outline">
              Add
            </button>
          </div>

          {formData.features.length > 0 && (
            <div className="feature-tags">
              {formData.features.map((feature, index) => (
                <span key={index} className="feature-tag">
                  {feature}
                  <button
                    type="button"
                    onClick={() => removeFeature(feature)}
                    className="feature-tag__remove"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
          <button
            type="submit"
            disabled={loading}
            className="btn btn--primary"
          >
            {loading ? 'Listing Land...' : 'List Land'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/lands')}
            className="btn btn--outline"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
