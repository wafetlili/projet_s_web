

class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

// Middleware global de gestion d'erreurs
const errorHandler = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    // Erreur de développement (détails complets)
    if (process.env.NODE_ENV === 'development') {
        res.status(err.statusCode).json({
            success: false,
            status: err.status,
            message: err.message,
            stack: err.stack,
            error: err
        });
    } 
    // Erreur de production (messages génériques)
    else {
        // Erreurs opérationnelles (connues)
        if (err.isOperational) {
            res.status(err.statusCode).json({
                success: false,
                message: err.message
            });
        } 
        // Erreurs de programmation (cachées)
        else {
            console.error('ERROR 💥:', err);
            res.status(500).json({
                success: false,
                message: 'Une erreur interne est survenue'
            });
        }
    }
};

// Gestionnaires d'erreurs spécifiques
const handleDuplicateKeyError = (err) => {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    return new AppError(`La valeur '${value}' pour le champ '${field}' existe déjà`, 400);
};

const handleValidationError = (err) => {
    const errors = Object.values(err.errors).map(el => el.message);
    return new AppError(`Données invalides: ${errors.join('. ')}`, 400);
};

const handleJWTError = () => new AppError('Token invalide. Veuillez vous reconnecter.', 401);
const handleJWTExpiredError = () => new AppError('Token expiré. Veuillez vous reconnecter.', 401);

module.exports = {
    AppError,
    errorHandler,
    handleDuplicateKeyError,
    handleValidationError,
    handleJWTError,
    handleJWTExpiredError
};