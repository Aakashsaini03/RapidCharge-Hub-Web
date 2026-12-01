import { useState, type ChangeEvent, type FormEvent } from 'react';
import './App.css';
import { useNavigate } from 'react-router-dom';



export const ROLES = {
  DRIVER: 'DRIVER',
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
} as const;

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/;

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

type FormData = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: (typeof ROLES)[keyof typeof ROLES];
  Vehicle_number: string;
  drivingLicenseNumber: string;
  stationName: string;
  phone: string;
};

type FormErrors = Partial<Record<keyof FormData, string>>;

type SignupPayload = {
  name: string;
  email: string;
  password: string;
  role: FormData['role'];
  phone?: string;
  Vehicle_number?: string;
  drivingLicenseNumber?: string;
  stationName?: string;
};

export default function Signup() {
  const navigate= useNavigate()
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: ROLES.DRIVER,
    Vehicle_number: '',
    drivingLicenseNumber: '',
    stationName: '',
    phone: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDriver = formData.role === ROLES.DRIVER;
  const isStationOwner = formData.role === ROLES.OWNER;

  const handleChange = (e: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    const fieldName = name as keyof FormData;
    if (errors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: '' }));
    }
    if (serverError) setServerError('');
    if (successMessage) setSuccessMessage('');
  };

  const validateForm = () => {
    const nextErrors: FormErrors = {};

    // name: @IsString() @IsNotEmpty() @MaxLength(50)[cite: 11]
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      nextErrors.name = 'Name is required.';
    } else if (trimmedName.length > 50) {
      nextErrors.name = 'Name must be at most 50 characters.';
    }

    // email: @IsEmail() @IsNotEmpty()[cite: 11]
    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    // password: @IsString() @MinLength(8) @MaxLength(32) @Matches(...)[cite: 11]
    if (!formData.password) {
      nextErrors.password = 'Password is required.';
    } else if (formData.password.length < 8 || formData.password.length > 32) {
      nextErrors.password = 'Password must be between 8 and 32 characters.';
    } else if (!PASSWORD_REGEX.test(formData.password)) {
      nextErrors.password =
        'Password must contain uppercase, lowercase, number, and special character (@$!%*?&).';
    }

    if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    // role: @IsEnum(UserRole)[cite: 11]
    if (!Object.values(ROLES).includes(formData.role)) {
      nextErrors.role = 'Please select a valid role.';
    }

    // Conditional fields when role === DRIVER[cite: 11]
    if (isDriver) {
      const trimmedVehicle = formData.Vehicle_number.trim();
      if (!trimmedVehicle) {
        nextErrors.Vehicle_number = 'Vehicle number is required for drivers.';
      } else if (trimmedVehicle.length > 100) {
        nextErrors.Vehicle_number =
          'Vehicle number must be at most 100 characters.';
      }

      if (!formData.drivingLicenseNumber.trim()) {
        nextErrors.drivingLicenseNumber =
          'Driving license number is required for drivers.';
      }
    }

    // Conditional field when role === OWNER[cite: 4, 7]
    if (isStationOwner) {
      const trimmedStation = formData.stationName.trim();
      if (!trimmedStation) {
        nextErrors.stationName = 'Station name is required for station owners.';
      } else if (trimmedStation.length > 100) {
        nextErrors.stationName =
          'Station name must be at most 100 characters.';
      }
    }

    // phone: @IsOptional() @IsString()[cite: 11]
    if (formData.phone.trim() && formData.phone.trim().length > 20) {
      nextErrors.phone = 'Phone number is too long.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildDtoPayload = () => {
    const payload: SignupPayload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      role: formData.role,
    };

    if (formData.phone.trim()) {
      payload.phone = formData.phone.trim();
    }

    if (isDriver) {
      payload.Vehicle_number = formData.Vehicle_number.trim();
      payload.drivingLicenseNumber = formData.drivingLicenseNumber.trim();
    }

    if (isStationOwner) {
      payload.stationName = formData.stationName.trim();
    }

    return payload;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    if (!validateForm()) return;

    const payload = buildDtoPayload();

    try {
      setIsSubmitting(true);
      const res = await fetch(`${API_URL}/users/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(', ')
          : data?.message || 'Sign up failed. Please check your details.';
        throw new Error(message);
      }

      const registeredEmail = formData.email.trim();
      setSuccessMessage(
        data?.message || 'Registration successful! Redirecting to login...',
      );

      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: ROLES.DRIVER,
        Vehicle_number: '',
        drivingLicenseNumber: '',
        stationName: '',
        phone: '',
      });

      setTimeout(() => {
        navigate('/login', { state: { registeredEmail } });
      }, 1000);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="card">
        <h1 className="heading">Create Account</h1>
        <p className="subheading">Sign up to get started on the web portal</p>

        {serverError && <div className="alertError">{serverError}</div>}
        {successMessage && (
          <div className="alertSuccess">{successMessage}</div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="group">
            <label htmlFor="role" className="label">
              Role *
            </label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="input"
            >
              <option value={ROLES.DRIVER}>DRIVER</option>
              <option value={ROLES.OWNER}>OWNER</option>
              <option value={ROLES.ADMIN}>ADMIN</option>
            </select>
            {errors.role && <span className="error">{errors.role}</span>}
          </div>

          <div className="group">
            <label htmlFor="name" className="label">
              Full Name * (max 50 chars)
            </label>
            <input
              id="name"
              name="name"
              type="text"
              maxLength={50}
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter full name"
              className="input"
            />
            {errors.name && <span className="error">{errors.name}</span>}
          </div>

          <div className="group">
            <label htmlFor="email" className="label">
              Email *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@example.com"
              className="input"
            />
            {errors.email && <span className="error">{errors.email}</span>}
          </div>

          <div className="group">
            <label htmlFor="phone" className="label">
              Phone (Optional)
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+91 9876543210"
              className="input"
            />
            {errors.phone && <span className="error">{errors.phone}</span>}
          </div>

          {isDriver && (
            <>
              <div className="group">
                <label htmlFor="Vehicle_number" className="label">
                  Vehicle Number * (max 100 chars)
                </label>
                <input
                  id="Vehicle_number"
                  name="Vehicle_number"
                  type="text"
                  maxLength={100}
                  value={formData.Vehicle_number}
                  onChange={handleChange}
                  placeholder="e.g. UP16AB1234"
                  className="input"
                />
                {errors.Vehicle_number && (
                  <span className="error">{errors.Vehicle_number}</span>
                )}
              </div>

              <div className="group">
                <label htmlFor="drivingLicenseNumber" className="label">
                  Driving License Number *
                </label>
                <input
                  id="drivingLicenseNumber"
                  name="drivingLicenseNumber"
                  type="text"
                  value={formData.drivingLicenseNumber}
                  onChange={handleChange}
                  placeholder="Enter driving license number"
                  className="input"
                />
                {errors.drivingLicenseNumber && (
                  <span className="error">
                    {errors.drivingLicenseNumber}
                  </span>
                )}
              </div>
            </>
          )}

          {isStationOwner && (
            <div className="group">
              <label htmlFor="stationName" className="label">
                Station Name * (max 100 chars)
              </label>
              <input
                id="stationName"
                name="stationName"
                type="text"
                maxLength={100}
                value={formData.stationName}
                onChange={handleChange}
                placeholder="Enter station name"
                className="input"
              />
              {errors.stationName && (
                <span className="error">{errors.stationName}</span>
              )}
            </div>
          )}

          <div className="group">
            <label htmlFor="password" className="label">
              Password * (8–32 chars, Aa1@)
            </label>
            <input
              id="password"
              name="password"
              type="password"
              minLength={8}
              maxLength={32}
              value={formData.password}
              onChange={handleChange}
              placeholder="Create a strong password"
              className="input"
            />
            {errors.password && (
              <span className="error">{errors.password}</span>
            )}
          </div>

          <div className="group">
            <label htmlFor="confirmPassword" className="label">
              Confirm Password *
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              minLength={8}
              maxLength={32}
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter password"
              className="input"
            />
            {errors.confirmPassword && (
              <span className="error">{errors.confirmPassword}</span>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="button">
            {isSubmitting ? 'Signing up...' : 'Sign Up'}
          </button>
        </form>
      </div>
    </div>
  );
}