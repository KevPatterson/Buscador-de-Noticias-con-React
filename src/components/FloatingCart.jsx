/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import SvgIcon from '@mui/material/SvgIcon';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

const ArticleIcon = (props) => (
  <SvgIcon {...props}>
    <path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm2 3v2h10V7zm0 4v2h10v-2zm0 4v2h7v-2z" />
  </SvgIcon>
);

const DownloadIcon = (props) => (
  <SvgIcon {...props}>
    <path d="M11 3h2v8h3l-4 4-4-4h3zM5 19h14v2H5z" />
  </SvgIcon>
);

const CloseIcon = (props) => (
  <SvgIcon {...props}>
    <path d="m18.3 5.71-1.41-1.41L12 9.17 7.11 4.3 5.7 5.71 10.59 10.6 5.7 15.49l1.41 1.41L12 12.01l4.89 4.89 1.41-1.41-4.89-4.89z" />
  </SvgIcon>
);

const FloatingCart = ({
  selectedCount,
  isLoading,
  hasPendingExtraction = false,
  incluirResumenes = false,
  onChangeIncluirResumenes,
  usarPlantillaDiario = false,
  onChangeUsarPlantillaDiario,
  onGenerate,
  onClearSelection,
}) => {
  // Solo se ofrece la opcion si el servidor tiene configurado el proveedor.
  const [resumenDisponible, setResumenDisponible] = useState(false);

  useEffect(() => {
    let activo = true;

    fetch('/api/resumen')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (activo) setResumenDisponible(Boolean(data?.disponible));
      })
      .catch(() => {
        if (activo) setResumenDisponible(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  if (selectedCount <= 0) return null;

  const buttonDisabled = isLoading || hasPendingExtraction || selectedCount === 0;

  return (
    <Paper
      elevation={0}
      sx={{
        position: 'fixed',
        right: { xs: 8, sm: 24 },
        bottom: { xs: 8, sm: 24 },
        zIndex: 1200,
        px: { xs: 1.1, sm: 1.6 },
        py: { xs: 0.95, sm: 1.25 },
        borderRadius: 1,
        width: { xs: 'calc(100vw - 16px)', sm: 'auto' },
        minWidth: { sm: 310 },
        maxWidth: { xs: 480, sm: 'none' },
        border: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'background.paper',
        boxShadow: '0 14px 24px rgba(0, 0, 0, 0.32)',
        '&::before': {
          content: '""',
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 2,
          backgroundColor: 'primary.main',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 0.85, sm: 1.4 },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Badge
            badgeContent={selectedCount}
            color="secondary"
            max={99}
            sx={{ '& .MuiBadge-badge': { fontFamily: '"IBM Plex Mono", monospace' } }}
          >
            <ArticleIcon sx={{ color: 'primary.main' }} />
          </Badge>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              fontFamily: '"IBM Plex Mono", monospace',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontSize: { xs: '0.65rem', sm: '0.73rem' },
            }}
          >
            Noticias seleccionadas
          </Typography>

          {resumenDisponible && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={incluirResumenes}
                  onChange={(event) => onChangeIncluirResumenes?.(event.target.checked)}
                  sx={{ py: 0.25 }}
                />
              }
              label={
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontFamily: '"IBM Plex Mono", monospace',
                    fontSize: { xs: '0.62rem', sm: '0.68rem' },
                  }}
                >
                  Resumir con IA
                </Typography>
              }
              sx={{ ml: 0 }}
            />
          )}

          <Tooltip title="Aplica la plantilla del boletín diario con sumario, encabezado y pie">
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={usarPlantillaDiario}
                  onChange={(event) => onChangeUsarPlantillaDiario?.(event.target.checked)}
                  sx={{ py: 0.25 }}
                />
              }
              label={
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontFamily: '"IBM Plex Mono", monospace',
                    fontSize: { xs: '0.62rem', sm: '0.68rem' },
                  }}
                >
                  Plantilla diario
                </Typography>
              }
              sx={{ ml: 0 }}
            />
          </Tooltip>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, width: { xs: '100%', sm: 'auto' } }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={isLoading || hasPendingExtraction ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />}
            onClick={onGenerate}
            disabled={buttonDisabled}
            sx={{
              whiteSpace: 'nowrap',
              px: { xs: 1.1, sm: 1.8 },
              minWidth: { xs: 0, sm: 176 },
              flexGrow: { xs: 1, sm: 0 },
              fontSize: { xs: '0.66rem', sm: '0.72rem' },
            }}
          >
            {isLoading ? 'Generando...' : hasPendingExtraction ? 'Preparando noticias...' : 'Generar Boletin en Word'}
          </Button>

          <Tooltip title="Descartar seleccionadas">
            <span>
              <IconButton
                color="error"
                aria-label="Descartar todas las noticias seleccionadas"
                onClick={onClearSelection}
                disabled={isLoading || hasPendingExtraction || selectedCount === 0}
                size="small"
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1,
                  color: 'text.secondary',
                  '&:hover': {
                    borderColor: 'secondary.main',
                    color: 'secondary.main',
                    backgroundColor: 'rgba(192, 57, 43, 0.08)',
                  },
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
    </Paper>
  );
};

export default FloatingCart;
