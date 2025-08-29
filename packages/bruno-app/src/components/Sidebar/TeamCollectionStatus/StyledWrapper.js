import styled from 'styled-components';

const StyledWrapper = styled.div`
  .team-collection-status {
    background: ${(props) => props.theme?.sidebar?.bg || '#f8f9fa'};
    border-bottom: 1px solid ${(props) => props.theme?.sidebar?.border || '#dee2e6'};
    padding: 8px 12px;
    margin: 0;
    position: relative;
    z-index: 1;
    min-height: 60px;
    box-sizing: border-box;
  }

  button {
    transition: background-color 0.2s ease;
    
    &:hover {
      background: ${(props) => props.theme?.sidebar?.collection?.hover?.bg || '#e9ecef'} !important;
    }
    
    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }

  .animate-spin {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  /* Ensure no overlap with collections below */
  & + * {
    margin-top: 0;
    border-top: none;
  }
`;

export default StyledWrapper;
