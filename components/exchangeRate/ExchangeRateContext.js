import React, { createContext, useContext, useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  fetchBlueDollarRate,
  getCachedBlueRate,
  setCachedBlueRate,
} from '../../utils/exchangeRate';

const DEFAULT_CONTEXT = {
  blueRate: null,
  updatedAt: null,
  isLoading: false,
  error: null,
};

export const ExchangeRateContext = createContext(DEFAULT_CONTEXT);

export function ExchangeRateProvider({ children }) {
  const [state, setState] = useState({
    blueRate: null,
    updatedAt: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const cached = getCachedBlueRate();
    if (cached) {
      setState({
        blueRate: cached.rate,
        updatedAt: cached.updatedAt,
        isLoading: false,
        error: null,
      });
      return () => {
        isMounted = false;
      };
    }

    fetchBlueDollarRate()
      .then(({ rate, updatedAt }) => {
        setCachedBlueRate(rate, updatedAt);
        if (isMounted) {
          setState({
            blueRate: rate,
            updatedAt,
            isLoading: false,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (isMounted) {
          setState({
            blueRate: null,
            updatedAt: null,
            isLoading: false,
            error: error?.message || 'Unable to load exchange rate',
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return <ExchangeRateContext.Provider value={state}>{children}</ExchangeRateContext.Provider>;
}

ExchangeRateProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function useExchangeRate() {
  return useContext(ExchangeRateContext);
}
